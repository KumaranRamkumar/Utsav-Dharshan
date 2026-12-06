import './globals.css';
import { Yatra_One, Mukta } from 'next/font/google';
import Navbar from '../components/Navbar';

const display = Yatra_One({ weight: '400', subsets: ['latin', 'devanagari'], variable: '--font-display', display: 'swap' });
const body = Mukta({ weight: ['400', '600', '700'], subsets: ['latin', 'devanagari'], variable: '--font-body', display: 'swap' });

export const metadata = {
  title: 'Utsav Darshan - City festivals and cultural calendar',
  description: 'Find fairs, yatras, melas and temple festivals happening in your city. Listed by the community, checked by admins.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <Navbar />
        <main className="mx-auto max-w-5xl px-4 pb-20 pt-6">{children}</main>
        <footer className="border-t border-ink/10 py-6 text-center text-sm text-ink/60">
          Utsav Darshan is a community calendar. Always confirm timings with the organisers.
        </footer>
      </body>
    </html>
  );
}
