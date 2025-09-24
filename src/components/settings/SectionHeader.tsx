interface SectionHeaderProps {
  label: string;
}

function SectionHeader({ label }: SectionHeaderProps) {
  return (
    <div className="flex flex-col gap-0">
      <div className="w-6 h-0.5 bg-accent-red rounded-full" />
      <span className="text-[11px] font-bold font-inter text-text-muted uppercase tracking-[2px] mt-2">
        {label}
      </span>
    </div>
  );
}

export default SectionHeader;
