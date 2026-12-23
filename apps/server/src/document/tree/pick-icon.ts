import { boardIcon, type PageIcon, pageIcons } from '@tracker/contract'
import { and, document, eq, isNull, sql, type Transaction } from '@tracker/database'

export async function pickIcon(
  transaction: Transaction,
  organizationId: string,
): Promise<PageIcon> {
  const used = await transaction
    .select({ icon: document.icon, count: sql<number>`count(*)::int` })
    .from(document)
    .where(
      and(
        eq(document.organizationId, organizationId),
        isNull(document.projectId),
        isNull(document.deletedAt),
      ),
    )
    .groupBy(document.icon)
  const countOf = (icon: PageIcon) => used.find((each) => each.icon === icon)?.count ?? 0
  return pageIcons
    .filter((icon) => icon !== boardIcon)
    .reduce((best, icon) => (countOf(icon) < countOf(best) ? icon : best))
}
