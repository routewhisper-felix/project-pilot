'use client'

import { useEffect, useState } from 'react'
import type { ModuleComponentProps, BrandToneGuideData } from '@/lib/modules/types'
import type { ExportQualityLevel } from '@/lib/business/export/types'
import ModuleBase, { ModuleHeader, ModuleSection } from './ModuleBase'
import { renderMarkdown } from '@/lib/modules/utils/markdown'

export default function BrandToneGuideModule({
  module,
  business,
  onUpdate,
  onStatusChange,
}: ModuleComponentProps) {
  const data = module.data as BrandToneGuideData | undefined
  const [htmlContent, setHtmlContent] = useState<string>('')

  // Convert markdown to HTML when guide content is available
  useEffect(() => {
    if (data?.guide) {
      const html = renderMarkdown(data.guide)
      setHtmlContent(html)
    } else {
      setHtmlContent('')
    }
  }, [data?.guide])

    return (
    <ModuleBase
      module={module}
      icon="🎨"
      title="Brand & Tone Guide"
      description="Comprehensive brand identity and communication guidelines"
    >

      {data?.guide && htmlContent ? (
      <div className="space-y-8">
          <ModuleHeader
            title="Brand & Tone Guide"
            subtitle="Comprehensive brand identity and communication guidelines"
            badge={
              data.qualityLevel ? (
            <span className="rounded-full border border-primary/30 bg-gradient-brand-subtle px-4 py-2 text-sm font-medium text-foreground capitalize">
              {data.qualityLevel}
            </span>
              ) : undefined
            }
          />

          <ModuleSection>
          <div
            className="markdown-content [&_h1]:text-3xl [&_h1]:font-bold [&_h1]:mb-4 [&_h1]:mt-6 [&_h1]:text-foreground [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:mb-3 [&_h2]:mt-5 [&_h2]:text-foreground [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:mb-2 [&_h3]:mt-4 [&_h3]:text-foreground [&_h4]:text-lg [&_h4]:font-semibold [&_h4]:mb-2 [&_h4]:mt-3 [&_h4]:text-foreground [&_p]:mb-4 [&_p]:text-foreground [&_p]:leading-relaxed [&_ul]:list-disc [&_ul]:list-inside [&_ul]:mb-4 [&_ul]:text-foreground [&_ol]:list-decimal [&_ol]:list-inside [&_ol]:mb-4 [&_ol]:text-foreground [&_li]:mb-2 [&_li]:text-foreground [&_strong]:font-bold [&_strong]:text-foreground [&_em]:italic [&_em]:text-foreground [&_a]:text-primary [&_a]:underline [&_a]:hover:text-primary/80 [&_blockquote]:border-l-4 [&_blockquote]:border-primary [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:mb-4 [&_blockquote]:text-foreground [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-sm [&_code]:font-mono [&_code]:text-foreground [&_pre]:bg-muted [&_pre]:p-4 [&_pre]:rounded [&_pre]:overflow-x-auto [&_pre]:mb-4 [&_pre]:text-foreground [&_table]:w-full [&_table]:border-collapse [&_table]:mb-4 [&_th]:border [&_th]:border-border [&_th]:px-4 [&_th]:py-2 [&_th]:bg-muted [&_th]:font-semibold [&_th]:text-foreground [&_td]:border [&_td]:border-border [&_td]:px-4 [&_td]:py-2 [&_td]:text-foreground [&_hr]:my-6 [&_hr]:border-border"
            dangerouslySetInnerHTML={{ __html: htmlContent }}
          />
          </ModuleSection>
        </div>
      ) : (

  // Fallback to structured display if guide markdown is not available
    <div className="space-y-8">
          <ModuleHeader
            title="Brand & Tone Guide"
            subtitle="Comprehensive brand identity and communication guidelines"
          />

      {/* Legacy display for backward compatibility */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {data?.brandValues && data.brandValues.length > 0 && (
              <ModuleSection title="Brand Values">
            <div className="flex flex-wrap gap-2">
              {data.brandValues.map((value, index) => (
                <span
                  key={index}
                  className="rounded-full border border-primary/30 bg-gradient-brand-subtle px-4 py-2 text-sm font-medium text-foreground"
                >
                  {value}
                </span>
              ))}
            </div>
              </ModuleSection>
        )}

        {data?.tone && (
              <ModuleSection title="Tone">
            <p className="text-base text-foreground leading-relaxed">{data.tone}</p>
              </ModuleSection>
        )}

        {data?.voice && (
              <ModuleSection title="Voice">
            <p className="text-base text-foreground leading-relaxed">{data.voice}</p>
              </ModuleSection>
        )}

        {data?.guidelines && (
              <div className="lg:col-span-2">
                <ModuleSection title="Guidelines">
            <p className="text-base text-foreground leading-relaxed whitespace-pre-wrap">
              {data.guidelines}
            </p>
                </ModuleSection>
          </div>
        )}
      </div>

      {!data?.brandValues && !data?.tone && !data?.voice && !data?.guidelines && (
            <ModuleSection>
              <p className="text-muted-foreground text-center">No brand and tone guide data available yet.</p>
            </ModuleSection>
          )}
        </div>
      )}
    </ModuleBase>
  )
}

