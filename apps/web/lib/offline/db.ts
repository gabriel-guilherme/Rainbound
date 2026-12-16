/*
 * IndexedDB da leitura offline (só no navegador). Três tabelas:
 * - books: dados de cada livro baixado (título, capa, progresso, marcadores...);
 * - files: o arquivo do livro, separado para a lista não carregar os arquivos;
 * - queue: mudanças feitas sem internet, esperando para subir (lib/offline/queue.ts).
 */

const DB_NAME = "rainbound-offline";
const DB_VERSION = 1;

export type StoreName = "books" | "files" | "queue";

let dbPromise: Promise<IDBDatabase> | null = null;

export function isOfflineStorageSupported() {
  return typeof indexedDB !== "undefined";
}

function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;

        if (!db.objectStoreNames.contains("books")) db.createObjectStore("books", { keyPath: "id" });
        if (!db.objectStoreNames.contains("files")) db.createObjectStore("files");
        if (!db.objectStoreNames.contains("queue")) {
          db.createObjectStore("queue", { keyPath: "seq", autoIncrement: true });
        }
      };

      request.onsuccess = () => {
        const db = request.result;

        /* Outra aba abriu uma versão nova: fecha esta conexão e abre de novo depois. */
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };

        resolve(db);
      };

      request.onerror = () => {
        dbPromise = null;
        reject(request.error);
      };
    });
  }

  return dbPromise;
}

function done(request: IDBRequest) {
  return new Promise<void>((resolve, reject) => {
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

function result<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function finished(transaction: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error ?? new Error("Transação cancelada."));
  });
}

export async function getItem<T>(store: StoreName, key: IDBValidKey): Promise<T | undefined> {
  const db = await openDb();

  return result(db.transaction(store).objectStore(store).get(key)) as Promise<T | undefined>;
}

export async function getAll<T>(store: StoreName): Promise<T[]> {
  const db = await openDb();

  return result(db.transaction(store).objectStore(store).getAll()) as Promise<T[]>;
}

export async function putItem(store: StoreName, value: unknown, key?: IDBValidKey) {
  const db = await openDb();

  await done(db.transaction(store, "readwrite").objectStore(store).put(value, key));
}

export async function deleteItem(store: StoreName, key: IDBValidKey) {
  const db = await openDb();

  await done(db.transaction(store, "readwrite").objectStore(store).delete(key));
}

/*
 * Várias tabelas numa transação só: tudo grava ou nada grava (ex.: o
 * arquivo e os dados de um livro baixado).
 */
export async function withStores(
  stores: StoreName[],
  work: (get: (store: StoreName) => IDBObjectStore) => void,
) {
  const db = await openDb();
  const transaction = db.transaction(stores, "readwrite");

  work((store) => transaction.objectStore(store));

  await finished(transaction);
}

/* Apaga o banco inteiro (ao sair da conta). */
export async function deleteDatabase() {
  if (dbPromise) {
    (await dbPromise.catch(() => null))?.close();
    dbPromise = null;
  }

  await new Promise<void>((resolve) => {
    const request = indexedDB.deleteDatabase(DB_NAME);

    request.onsuccess = () => resolve();
    request.onerror = () => resolve();
    request.onblocked = () => resolve();
  });
}
