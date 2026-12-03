import './globals.css';
import Shell from '@/components/Shell';
export const metadata={title:'SM Fitness Admin',robots:{index:false,follow:false},manifest:'/manifest.webmanifest',appleWebApp:{capable:true,statusBarStyle:'default',title:'SM Fitness'}};
// eslint-disable-next-line @next/next/no-page-custom-font -- keep the original Inter/Roboto pairing from the dashboard design.
export default function L({children}){return <html lang="en"><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Roboto:wght@300;400;500&display=swap"/><meta name="theme-color" content="#f3f4f2"/></head><body><Shell>{children}</Shell></body></html>}
