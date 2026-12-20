import { randomUUID } from "node:crypto";

import {
  BOOK_FILE_TYPES,
  type BookFileExtension,
  formatFileSize,
  buildUploadedBookPath,
  getBookFileExtension,
  isUploadedBookPath,
  MAX_BOOK_FILE_SIZE,
} from "../files";
import cloudinary from "../../common/server/cloudinary";
import { RuleError } from "../../common/errors";
import { deleteObject, getObjectSize, presignObjectUrl } from "../../common/server/r2";
import {
  cleanupExpiredUploads,
  forgetPendingUpload,
  registerPendingUpload,
} from "./pendingUploads";
import { assertStorageAvailable } from "./quota";

export async function uploadBookCover(file: File) {
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  return new Promise<{
    url: string;
    publicId: string;
  }>((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "books/covers",
        resource_type: "image",
      },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new Error("Falha no upload"));
          return;
        }

        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      },
    );

    uploadStream.end(buffer);
  });
}

/*
 * ==========================================
 * ARQUIVO DO LIVRO (upload direto do navegador)
 * ==========================================
 *
 * O arquivo não passa pelo servidor: a Vercel limita o corpo das
 * requisições a ~4,5 MB. O servidor só gera uma URL pré-assinada de
 * upload no R2 e, depois, confere o arquivo que chegou ao bucket. Cada URL
 * entregue fica registrada (books/pendingUploads.ts) até o arquivo
 * virar livro ou vencer.
 */

/* Prazo para o navegador começar o envio depois de receber a URL. */
const UPLOAD_URL_EXPIRES_IN = 30 * 60;

/*
 * `replacingBookId`: livro cujo arquivo está sendo trocado (o antigo não
 * conta no espaço usado, porque será apagado). Lança StorageLimitError
 * se o arquivo não cabe no espaço do usuário.
 */
export async function createBookUploadUrl(
  userId: string,
  fileName: string,
  size: number,
  replacingBookId?: number,
) {
  const extension = getBookFileExtension(fileName);

  if (!extension) {
    throw new RuleError("Formato não suportado. Use EPUB, PDF ou CBZ.");
  }

  if (!Number.isSafeInteger(size) || size <= 0 || size > MAX_BOOK_FILE_SIZE) {
    throw new RuleError(
      `O arquivo deve ter no máximo ${formatFileSize(MAX_BOOK_FILE_SIZE)}.`,
    );
  }

  /* Envios abandonados (desta pessoa ou de outras) liberam o espaço antes. */
  await cleanupExpiredUploads();
  await assertStorageAvailable(userId, size, replacingBookId);

  /* Cada usuário tem a própria pasta: books/<userId>/<uuid>.<ext>. */
  const path = buildUploadedBookPath(userId, `${randomUUID()}.${extension}`);

  await registerPendingUpload(userId, path, size);

  return {
    path,
    signedUrl: await presignObjectUrl(path, "PUT", UPLOAD_URL_EXPIRES_IN, size),
    contentType: BOOK_FILE_TYPES[extension].contentType,
  };
}

/*
 * Confere se o caminho foi gerado por createBookUploadUrl PARA ESTE
 * usuário (pasta dele) e se o arquivo realmente existe no bucket dentro
 * do limite de tamanho. A URL de envio já trava o tamanho anunciado
 * (Content-Length assinado); a conferência aqui é a garantia final, e o
 * que passar do limite (do arquivo ou do espaço do usuário) é apagado.
 */
export async function verifyUploadedBookFile(
  path: string,
  userId: string,
  replacingBookId?: number,
) {
  if (!isUploadedBookPath(path, userId)) {
    throw new RuleError("Caminho de arquivo inválido.");
  }

  const size = await getObjectSize(path);

  if (size === null) {
    throw new RuleError("O arquivo do livro não foi encontrado no storage.");
  }

  if (size > MAX_BOOK_FILE_SIZE) {
    await cleanupStorage([deleteBookFile(path)]);

    throw new RuleError(
      `O arquivo deve ter no máximo ${formatFileSize(MAX_BOOK_FILE_SIZE)}.`,
    );
  }

  /*
   * Confere de novo com o tamanho real: o navegador pode ter mandado um
   * arquivo diferente do anunciado, ou outro envio ocupou o espaço.
   */
  try {
    /* O registro deste envio não conta: o tamanho real já entra aqui. */
    await assertStorageAvailable(userId, size, replacingBookId, path);
  } catch (error) {
    await cleanupStorage([deleteBookFile(path)]);

    throw error;
  }

  const extension = getBookFileExtension(path) as BookFileExtension;

  return {
    filePath: path,
    format: BOOK_FILE_TYPES[extension].format,
    fileSize: size,
  };
}

export async function deleteBookCover(publicId: string) {
  await cloudinary.uploader.destroy(publicId);
}

export async function deleteBookFile(filePath: string) {
  await deleteObject(filePath);
  await forgetPendingUpload(filePath);
}

/*
 * Limpeza que não deve interromper o fluxo principal:
 * falhas são apenas registradas no log.
 */
export async function cleanupStorage(tasks: Array<Promise<unknown>>) {
  const results = await Promise.allSettled(tasks);

  for (const result of results) {
    if (result.status === "rejected") {
      console.error("Falha ao limpar storage:", result.reason);
    }
  }
}
