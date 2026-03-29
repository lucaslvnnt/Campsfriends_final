import './globals.css';
import { AuthProvider } from '../components/AuthProvider';
import Navbar from '../components/Navbar';

export const metadata = {
  title: 'Camping Friends',
  description: 'Rencontre des campeurs et fais des amis en temps reel.'
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body className="min-h-screen bg-hero-gradient">
        <AuthProvider>
          <Navbar />
          <main className="px-4 md:px-10 py-8 pb-32 max-w-6xl mx-auto">{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
