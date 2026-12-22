import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { API_BASE_URL } from '../../config/api';
import { ArrowLeft, ArrowRight, ArrowUpRight, AlertCircle, BookOpen, ChevronRight, Clock3, FileText, LifeBuoy, LockKeyhole, Search } from 'lucide-react';
import logo from '../../assets/images/logo.png';

export default function HelpCenter() {
  const { articleId } = useParams();
  const { token, role, loading: authLoading } = useAuth();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [categories, setCategories] = useState([]);
  const [retry, setRetry] = useState(0);
  const member = Boolean(token && ['shipper', 'customer'].includes(role));
  const dashboard = member ? `/${role}/dashboard` : '/';
  useEffect(() => {
    if (authLoading) return;
    const controller = new AbortController();
    setLoading(true); setError(''); setData(null);
    const timer = setTimeout(async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/help${articleId ? `/${articleId}` : ''}`, {
          headers: member ? { Authorization: `Bearer ${token}` } : {},
          params: articleId ? {} : { search, category, page }, signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setData(response.data);
          if (response.data.categories) setCategories(response.data.categories);
        }
      } catch (e) {
        if (!controller.signal.aborted) setError(e.response?.data?.message || 'Unable to load help. Please try again.');
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }, 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [articleId, token, member, authLoading, search, category, page, retry]);
  useEffect(() => { window.scrollTo(0, 0); }, [articleId, page]);
  useEffect(() => { setCategories([]); setCategory(''); setPage(1); }, [member]);
  const article = data?.article;
  const articles = Array.isArray(data?.articles) ? data.articles : [];
  const articleContent = typeof article?.content === 'string' ? article.content : '';
  const busy = loading || authLoading;
  const totalPages = Math.max(1, Math.ceil((data?.total || 0) / 20));
  const supportPath = member ? `/${role}/support` : '/login';
  const resetFilters = () => { setSearch(''); setCategory(''); setPage(1); };
  return (
    <div className="min-h-screen bg-[#FAF8F4] font-montserrat text-[#17202E]">
      <a href="#help-content" className="sr-only focus:not-sr-only focus:block focus:bg-white focus:p-4">Skip to help content</a>
      <header className="border-b border-[#E9E3D9] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <Link to={dashboard} aria-label="HorseShipt home"><img src={logo} alt="HorseShipt" className="h-8 w-auto sm:h-9" /></Link>
          <nav aria-label="Help navigation" className="flex items-center gap-5 text-sm font-medium sm:gap-7">
            <Link to={dashboard} className="hidden text-slate-600 hover:text-[#8B692A] sm:block">{member ? 'Dashboard' : 'Back to home'}</Link>
            <Link to={supportPath} className="text-slate-600 hover:text-[#8B692A]">Contact support</Link>
            {!member && <Link to="/login" className="rounded-lg border border-[#D7C292] px-4 py-2.5 text-[#735720] transition hover:bg-[#FCF7EC]">Sign in <ArrowUpRight size={14} className="ml-1 inline" /></Link>}
          </nav>
        </div>
      </header>

      {!articleId && <section className="border-b border-[#E5DED1] bg-[#F1EADB]">
        <div className="mx-auto max-w-7xl px-5 pb-10 pt-10 sm:px-8 sm:pb-12 sm:pt-14">
          <p className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#806229]"><BookOpen size={16} /> HorseShipt Help Center</p>
          <h1 className="max-w-2xl text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">A little guidance.<br />A smoother shipment.</h1>
          <p className="mt-5 max-w-xl text-sm leading-7 text-[#646056] sm:text-base">Find step-by-step instructions and answers to your questions, all in one place.</p>
          <div className="relative mt-7 max-w-2xl">
            <Search aria-hidden="true" size={21} className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-[#937744]" />
            <input aria-label="Search help articles" type="search" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="What can we help you with?" className="w-full rounded-xl border border-[#DCD0B8] bg-white py-4 pl-14 pr-5 text-sm shadow-sm outline-none transition placeholder:text-slate-400 focus:border-[#BF9B53] focus:ring-4 focus:ring-[#BF9B53]/10 sm:py-5" />
          </div>
          {!member && <p className="mt-4 text-xs leading-6 text-[#746B5C]">Looking for account-specific guidance? <Link to="/login" className="font-semibold underline underline-offset-4 hover:text-[#3F3320]">Sign in for member guides</Link>.</p>}
        </div>
      </section>}

      <main id="help-content" className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12">
        {articleId && <nav aria-label="Breadcrumb" className="mb-7 flex items-center gap-2 text-sm text-slate-500"><Link to="/help" className="flex items-center gap-2 hover:text-[#8B692A]"><ArrowLeft size={15} /> Help Center</Link><ChevronRight size={14} /><span>Guide</span></nav>}
        <div className="grid items-start gap-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-10">
          <aside className="min-w-0 space-y-5 lg:sticky lg:top-6">
            {!articleId && <section aria-label="Help categories">
              <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">Browse by category</h2>
              <div className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
                {['', ...categories].map(item => <button key={item || 'all'} onClick={() => { setCategory(item); setPage(1); }} aria-pressed={category === item} className={`flex shrink-0 items-center justify-between gap-3 rounded-lg px-4 py-3 text-left text-sm transition lg:w-full ${category === item ? 'bg-[#17202E] font-semibold text-white' : 'border border-[#E9E3D9] bg-white text-slate-600 hover:border-[#C7AB72] lg:border-transparent lg:bg-transparent'}`}><span className="flex min-w-0 items-center gap-3"><BookOpen size={16} className="shrink-0" /><span className="break-words">{item || 'All guides'}</span></span><ChevronRight size={14} className="hidden lg:block" /></button>)}
              </div>
            </section>}
            {articleId && article && <div className="hidden rounded-xl border border-[#E9E3D9] bg-white p-5 lg:block"><p className="text-[11px] font-bold uppercase tracking-[0.15em] text-slate-500">About this guide</p><p className="mt-4 text-sm font-semibold">{article.category}</p><p className="mt-2 flex items-center gap-2 text-xs text-slate-500"><Clock3 size={13} /> {Math.max(1, Math.ceil(articleContent.split(/\s+/).length / 200))} min read</p><p className="mt-4 text-xs leading-6 text-slate-500">Updated {new Date(article.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p></div>}
            <div className="hidden rounded-xl border border-[#E3D7BE] bg-[#F4EEE1] p-5 lg:block">
              <span className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#927033]"><LifeBuoy size={22} /></span>
              <h2 className="font-semibold">We're here to help</h2><p className="mt-2 text-xs leading-6 text-[#756C5B]">Can't find the answer? Send our team a message.</p>
              <Link to={supportPath} className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-[#735720] hover:underline">{member ? 'Contact support' : 'Sign in to contact support'}<ArrowUpRight size={14} /></Link>
            </div>
          </aside>

          <div className="min-w-0">
            {!articleId && <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-[#E5DED1] pb-5"><div><p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#947334]">Explore the knowledge base</p><h2 className="text-2xl font-semibold tracking-tight">{search ? 'Search results' : category || 'All help guides'}</h2></div>{!busy && !error && data && <span className="text-xs text-slate-500">{data.total} {data.total === 1 ? 'guide' : 'guides'}{search ? ` for “${search}”` : ''}</span>}</div>}
            {busy && <div role="status" aria-live="polite"><span className="sr-only">Loading help articles...</span><div aria-hidden="true" className="grid gap-4 sm:grid-cols-2">{[1, 2, 3, 4].map(item => <div key={item} className="animate-pulse rounded-xl border border-[#E9E3D9] bg-white p-6"><div className="mb-5 h-9 w-9 rounded-lg bg-[#F1EDE5]" /><div className="mb-3 h-3 w-20 rounded bg-[#F1EDE5]" /><div className="h-5 w-4/5 rounded bg-[#F1EDE5]" /><div className="mt-6 h-3 w-24 rounded bg-[#F1EDE5]" /></div>)}</div></div>}
            {!busy && error && <div role="alert" className="rounded-xl border border-red-200 bg-white p-8"><AlertCircle size={25} className="mb-4 text-red-600" /><h2 className="font-semibold">We couldn't open this help page</h2><p className="mt-2 text-sm leading-6 text-slate-600">{error}</p><div className="mt-5 flex flex-wrap gap-4 text-sm"><button onClick={() => setRetry(value => value + 1)} className="font-semibold text-[#735720] underline">Try again</button><Link to="/help" className="underline">All guides</Link>{!member && <Link to="/login" className="underline">Sign in</Link>}</div></div>}
            {!busy && !error && article && <article className="overflow-hidden rounded-2xl border border-[#E9E3D9] bg-white shadow-sm">
              <div className="border-b border-[#EEE8DE] px-6 py-7 sm:px-10 sm:py-9"><div className="mb-5 flex flex-wrap gap-2"><span className="rounded-md bg-[#F6F0E2] px-3 py-1.5 text-xs font-semibold text-[#806229]">{article.category}</span>{article.visibility === 'members' && <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-3 py-1.5 text-xs text-slate-600"><LockKeyhole size={12} /> Member guide</span>}</div><h1 className="break-words text-2xl font-semibold leading-snug tracking-tight sm:text-4xl">{article.title}</h1><p className="mt-4 flex items-center gap-2 text-xs text-slate-500"><Clock3 size={13} /> {Math.max(1, Math.ceil(articleContent.split(/\s+/).length / 200))} min read</p></div>
              <div className="space-y-8 px-6 py-7 sm:px-10 sm:py-9"><div className="help-article-content break-words text-sm leading-8 text-slate-700 sm:text-base sm:leading-8" dangerouslySetInnerHTML={{ __html: /<\/?[a-z][\s\S]*>/i.test(articleContent) ? articleContent : articleContent.split(/\n{2,}/).map(paragraph => `<p>${paragraph.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')}</p>`).join('') }} />
                {article.resources?.length > 0 && <section className="space-y-4 border-t border-[#EEE8DE] pt-7"><h2 className="text-lg font-semibold">Screenshots & resources</h2>{article.resources.map((resource, index) => <div key={resource._id || index} className="overflow-hidden rounded-xl border border-[#E9E3D9]">{resource.type === 'image' && <img src={resource.url} alt={resource.label} loading="lazy" referrerPolicy="no-referrer" className="mx-auto max-h-[600px] max-w-full object-contain" />}<a className="flex items-center justify-between gap-3 bg-[#FCFBF8] p-4 text-sm font-medium text-[#735720] hover:underline" href={resource.url} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer"><span className="flex min-w-0 items-center gap-3"><FileText size={17} className="shrink-0" /><span className="break-words">{resource.label}</span></span><ArrowUpRight size={16} className="shrink-0" /></a></div>)}</section>}
              </div>
              <div className="border-t border-[#EEE8DE] bg-[#FCFBF8] px-6 py-5 sm:px-10"><Link to="/help" className="inline-flex items-center gap-2 text-sm font-semibold text-[#735720]"><ArrowLeft size={15} /> Browse more guides</Link></div>
            </article>}
            {!busy && !error && !articleId && data && <>
              {articles.length === 0 ? <div className="rounded-2xl border border-[#E9E3D9] bg-white px-6 py-14 text-center"><span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F6F0E2] text-[#947334]">{search || category ? <Search size={25} /> : <BookOpen size={25} />}</span><h3 className="text-lg font-semibold">{search || category ? 'No matching guides' : 'Guides are on their way'}</h3><p className="mx-auto mt-3 max-w-sm text-sm leading-7 text-slate-500">{search || category ? 'Try a different keyword or browse all categories to find the answer you need.' : 'Our team is preparing helpful instructions. You can contact support for help in the meantime.'}</p>{(search || category) && <button className="mt-6 rounded-lg border border-[#D7C292] px-5 py-2.5 text-sm font-semibold text-[#735720] hover:bg-[#FCF7EC]" onClick={resetFilters}>Clear filters</button>}</div> : <div className="grid gap-4 sm:grid-cols-2">{articles.map(item => <Link className="group flex min-h-[210px] flex-col rounded-xl border border-[#E9E3D9] bg-white p-6 transition duration-200 hover:-translate-y-0.5 hover:border-[#C7AB72] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BF9B53]" to={`/help/${item._id}`} key={item._id}><div className="mb-5 flex items-center justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F6F0E2] text-[#9A7839]"><BookOpen size={20} /></span>{item.visibility === 'members' && <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500"><LockKeyhole size={11} /> Members</span>}</div><p className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#947334]">{item.category}</p><h3 className="mb-6 mt-2 break-words text-base font-semibold leading-7">{item.title}</h3><span className="mt-auto inline-flex items-center justify-between gap-3 border-t border-[#F1EDE5] pt-4 text-xs font-semibold text-slate-500 group-hover:text-[#806229]">Read guide<ArrowRight size={16} className="transition group-hover:translate-x-1" /></span></Link>)}</div>}
              {totalPages > 1 && <nav aria-label="Article pages" className="mt-7 flex items-center justify-between gap-3 border-t border-[#E5DED1] pt-6 text-xs"><button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="flex items-center gap-2 rounded-lg border border-[#E0D8CB] bg-white px-4 py-2.5 disabled:opacity-40"><ArrowLeft size={14} /> Previous</button><span className="text-slate-500">{page} / {totalPages}</span><button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="flex items-center gap-2 rounded-lg border border-[#E0D8CB] bg-white px-4 py-2.5 disabled:opacity-40">Next <ArrowRight size={14} /></button></nav>}
            </>}
          </div>
        </div>
        <section className="mt-12 flex flex-col gap-5 rounded-2xl border border-[#E3D7BE] bg-[#F1EADB] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8"><div className="flex items-start gap-4"><LifeBuoy size={27} className="mt-1 shrink-0 text-[#927033]" /><div><h2 className="text-lg font-semibold">Still have a question?</h2><p className="mt-2 text-sm leading-6 text-[#756C5B]">Our support team can help you find your next step.</p></div></div><Link to={supportPath} className="inline-flex shrink-0 items-center justify-center gap-3 rounded-lg bg-[#17202E] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#303D50]">{member ? 'Contact support' : 'Sign in for support'}<ArrowUpRight size={16} /></Link></section>
      </main>
      <footer className="border-t border-[#E5DED1] bg-white"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-6 text-xs text-slate-500 sm:px-8"><span>HorseShipt · Help Center</span><nav aria-label="Legal" className="flex gap-5"><Link to="/privacy-policy" className="hover:text-[#806229]">Privacy Policy</Link><Link to="/terms-conditions" className="hover:text-[#806229]">Terms & Conditions</Link></nav></div></footer>
    </div>
  );
}
