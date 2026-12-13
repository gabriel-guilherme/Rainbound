import { getCurrentUser, isApproved } from "@/lib/auth/session";
import { parseCatalogType } from "@/lib/search/rules";
import { COVERS_PER_REQUEST, findVolumeCovers } from "@/lib/search/volumeCovers";
import { parseSeriesName, parseVolumeNumber } from "@/lib/series/rules";
import { parseVolumeNames } from "@/lib/series/titles";

/*
 * Capa de cada volume de uma série (`?serie=&tipo=&volumes=1,2,3`, e
 * `&nomes={"3":"A Queda"}` com o nome próprio de algum volume), para o
 * cadastro em lote e o "Buscar capas" da página da série. O navegador pede
 * de COVERS_PER_REQUEST em COVERS_PER_REQUEST, para mostrar o andamento.
 */
export async function GET(request: Request) {
  const user = await getCurrentUser();

  if (!isApproved(user)) {
    return Response.json({ error: "Não autorizado." }, { status: 401 });
  }

  const params = new URL(request.url).searchParams;
  const name = parseSeriesName(params.get("serie"));
  const volumes = [
    ...new Set(
      (params.get("volumes") ?? "")
        .split(",")
        .filter((part) => part.trim() !== "")
        .map(parseVolumeNumber)
        .filter((volume): volume is number => volume !== null),
    ),
  ].slice(0, COVERS_PER_REQUEST);

  if (!name || volumes.length === 0) return Response.json({ covers: {} });

  try {
    const covers = await findVolumeCovers(
      name,
      parseCatalogType(params.get("tipo")),
      volumes,
      parseVolumeNames(params.get("nomes")),
    );

    return Response.json({ covers }, { headers: { "Cache-Control": "private, max-age=300" } });
  } catch (error) {
    console.error("Busca de capas falhou:", error);

    return Response.json({ error: "A busca de capas falhou. Tente de novo." }, { status: 502 });
  }
}
