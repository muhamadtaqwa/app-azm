import {useEffect,useState,type ReactNode} from 'react';import {Head,Link,router,usePage} from '@inertiajs/react';import {LayoutDashboard,Sprout,Wallet,Settings2,LogOut,Check,Menu,Plus,X} from 'lucide-react';import {cn} from '@/lib/utils';import type {SharedProps} from '@/lib/types';import {Button} from '@/components/ui/button';
import { appName } from '@/lib/app-name';
import { InstallButton } from '@/components/install-button';
import { GuideButton } from '@/components/guide-button';
const nav=[{href:'/',label:'Beranda',icon:LayoutDashboard},{href:'/ibadah',label:'Taman Ibadah',icon:Sprout},{href:'/keuangan',label:'Keuangan',icon:Wallet},{href:'/pengaturan',label:'Pengaturan',icon:Settings2}];

const mobileNav = [...nav.slice(0, 2), null, ...nav.slice(2)];

function MobileNavigation({ active }: { active: (href: string) => boolean }) {
  return (
    <nav
      aria-label="Navigasi HP"
      className="safe-bottom fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-[#fffefa]/95 px-1 pt-1.5 backdrop-blur lg:hidden"
    >
      {mobileNav.map(item => item ? (
        <Link
          key={item.href}
          href={item.href}
          aria-current={active(item.href) ? 'page' : undefined}
          className={cn(
            'flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-semibold sm:min-h-14 sm:gap-1',
            active(item.href) ? 'text-primary' : 'text-muted-foreground',
          )}
        >
          <item.icon aria-hidden="true" className="size-[19px] sm:size-[21px]" strokeWidth={active(item.href) ? 2.4 : 1.8} />
          {item.label === 'Taman Ibadah' ? 'Ibadah' : item.label}
        </Link>
      ) : (
        <Link
          key="catat-ibadah"
          href="/ibadah?catat=hari-ini"
          preserveState={false}
          aria-label="Catat ibadah hari ini"
          title="Catat ibadah hari ini"
          className="relative -top-4 mx-auto grid size-13 place-items-center rounded-full border-4 border-[#fffefa] bg-primary text-white shadow-md hover:bg-[#315b42] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:-top-5 sm:size-14"
        >
          <Plus className="size-6" strokeWidth={2.5} aria-hidden="true" />
        </Link>
      ))}
    </nav>
  );
}
export default function AppLayout({children,title,dashboard=false}:{children:ReactNode;title:string;dashboard?:boolean}){const {props,url}=usePage<SharedProps>();const [message,setMessage]=useState(props.flash?.success);const [mobile,setMobile]=useState(false);useEffect(()=>{setMessage(props.flash?.success);if(props.flash?.success){const t=setTimeout(()=>setMessage(undefined),3500);return()=>clearTimeout(t)}},[props.flash?.success]);const path=url.split('?')[0];const name=props.auth.user?.name??'Sahabat';const active=(href:string)=>href==='/'?path==='/':path.startsWith(href);return <><Head title={title}/><div className={cn("min-h-screen bg-background [--sidebar-width:14.75rem]", dashboard && "lg:bg-[#eff3ef]")}><aside className={cn('fixed inset-y-0 left-0 z-40 flex w-(--sidebar-width) flex-col border-r border-border bg-[#fffefa] p-4 transition-transform lg:translate-x-0',mobile?'translate-x-0':'-translate-x-full',dashboard&&'lg:bg-white')}><Link href="/" className="mb-6 flex items-center gap-2.5"><div className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[#dceadc] text-primary"><Sprout className="size-5"/></div><div className="min-w-0"><p className="whitespace-nowrap text-[16px] font-semibold leading-tight tracking-tight">{appName}</p></div></Link><nav className="space-y-1" aria-label="Menu utama">{nav.map(n=><Link key={n.href} href={n.href} aria-current={active(n.href)?"page":undefined} onClick={()=>setMobile(false)} className={cn('nav-link flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold',active(n.href)?'bg-[#e2eddf] text-[#365b42]':'text-muted-foreground hover:bg-muted')}><n.icon className="size-5"/>{n.label}</Link>)}</nav><div className="mt-auto space-y-2"><GuideButton /><InstallButton /><div className="flex items-center gap-2 pt-2"><div className="grid size-9 shrink-0 place-items-center rounded-full bg-[#e9ddd8] text-sm font-bold text-[#875e60]">{name.slice(0,1).toUpperCase()}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{name}</p></div><Button variant="ghost" size="icon" title="Keluar" aria-label="Keluar" onClick={()=>router.post('/logout')}><LogOut/></Button></div></div></aside>{mobile&&<button aria-label="Tutup menu" className="fixed inset-0 z-30 bg-black/25 lg:hidden" onClick={()=>setMobile(false)}/>}<div className="lg:pl-(--sidebar-width)"><header className="sticky top-0 z-20 flex h-13 items-center justify-between gap-3 border-b border-border bg-[#f7f8f2]/95 px-4 backdrop-blur sm:h-16 md:px-7 lg:hidden"><div className="flex items-center gap-2"><button type="button" className="grid size-11 place-items-center rounded-xl hover:bg-muted lg:hidden" aria-label="Buka menu" onClick={()=>setMobile(!mobile)}>{mobile?<X className="size-5"/>:<Menu className="size-5"/>}</button><span className="text-lg font-semibold leading-tight tracking-tight">{appName}</span></div><div className="flex items-center gap-1.5"><GuideButton compact /><InstallButton compact /></div></header><main className={cn("mx-auto max-w-[1420px] space-y-3 px-3.5 pb-20 pt-3 sm:space-y-4 sm:px-7 sm:pb-24 sm:pt-4 lg:pb-7 lg:pt-5",dashboard&&"sm:space-y-3")}>{children}</main></div><MobileNavigation active={active} />{message&&<div role="status" className="fixed right-4 top-16 sm:top-[76px] z-[100] flex max-w-[90vw] items-center gap-2 rounded-xl border border-[#d2e2cf] bg-white px-4 py-3 text-sm font-semibold shadow-lg"><Check className="size-4 text-primary"/>{message}<button aria-label="Tutup pemberitahuan" className="ml-2" onClick={()=>setMessage(undefined)}><X className="size-4"/></button></div>}</div></>}
