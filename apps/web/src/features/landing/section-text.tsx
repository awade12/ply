type SectionTextProps = { title: string; text: string }

export function SectionText({ title, text }: SectionTextProps) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-x-10 gap-y-4 sm:mb-12 lg:flex-row">
      <h2 className="max-w-155 font-display text-[34px] leading-10 font-medium tracking-[-0.03em] text-balance sm:text-[44px] sm:leading-[50px]">
        {title}
      </h2>
      <p className="max-w-120 text-[17px] leading-7 font-normal text-ink-soft sm:text-lg sm:leading-7 lg:w-120">
        {text}
      </p>
    </div>
  )
}
