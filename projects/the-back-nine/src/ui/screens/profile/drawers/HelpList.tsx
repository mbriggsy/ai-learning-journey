/**
 * src/ui/screens/profile/drawers/HelpList.tsx: a lead line and its bulleted items, in a drawer's quiet help type. A real
 * list, so each item starts its own line (insight 161: a label is structure only where its form marks it). Shared by the
 * Pre-retirement living expenses drawer's two cost lists and the Living expenses drawer's budget leave-out list. Every
 * word is a prop.
 */
export function HelpList({ lead, items }: { readonly lead: string; readonly items: readonly string[] }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-label text-stone-600">{lead}</p>
      <ul className="list-disc pl-5 text-label text-stone-600">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}
