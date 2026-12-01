interface SectionHeadingProps {
  title: string
  intro?: string
  id?: string
}

export default function SectionHeading({ title, intro, id }: SectionHeadingProps) {
  return (
    <div className="grid gap-4 md:grid-cols-12 md:items-end">
      <h2
        id={id}
        className="font-display text-[clamp(2rem,4.2vw,3.6rem)] font-semibold leading-[0.95] tracking-[-0.045em] md:col-span-7"
      >
        {title}
      </h2>
      {intro && (
        <p className="max-w-md font-text text-[16px] leading-7 text-muted md:col-span-5 md:justify-self-end">
          {intro}
        </p>
      )}
    </div>
  )
}
