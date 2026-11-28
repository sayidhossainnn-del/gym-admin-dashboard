import './globals.css';
import Shell from '@/components/Shell';
export const metadata={title:'SM Fitness Admin',robots:{index:false,follow:false}};
export default function L({children}){return <html lang="en"><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Roboto:wght@300;400;500&display=swap"/></head><body><Shell>{children}</Shell></body></html>}
