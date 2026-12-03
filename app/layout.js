import './globals.css';
import Shell from '@/components/Shell';
export const metadata={title:'SM Fitness Admin',robots:{index:false,follow:false},manifest:'/manifest.webmanifest',appleWebApp:{capable:true,statusBarStyle:'default',title:'SM Fitness'}};
export default function L({children}){return <html lang="en"><head><meta name="theme-color" content="#f3f4f2"/></head><body><Shell>{children}</Shell></body></html>}
