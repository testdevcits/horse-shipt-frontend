import React from "react";

const PageHeader = ({ icon: Icon, title, description, search, action, badge, children, className = "" }) => (
  <header className={`mb-6 flex min-h-[82px] flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-start lg:justify-between ${className}`}>
    <div className="min-w-0">
      <div className="flex items-center gap-3">
        {Icon && <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#BF9B53] text-white"><Icon size={20} /></span>}
        <div><h1 className="text-[32px] font-semibold leading-[40px] text-[#0f172a]">{title}</h1>{badge}</div>
      </div>
      {description && <p className="mt-1 text-[14px] leading-[22px] text-slate-500">{description}</p>}
    </div>
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      {search && <div className="min-w-[260px]">{search}</div>}
      {action && <button type="button" onClick={action.onClick} disabled={action.disabled} className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#BF9B53] px-4 text-xs font-bold uppercase text-white transition hover:bg-[#a88745] disabled:cursor-not-allowed disabled:opacity-60">{action.icon && <action.icon size={16} />}{action.label}</button>}
      {children}
    </div>
  </header>
);

export default PageHeader;
