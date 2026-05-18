import { DocsExperience } from '@/features/docs/DocsExperience'
import { docsConfig } from '@/features/docs/docsContent'

export function DocsPage() {
  return <DocsExperience config={docsConfig} />
}
