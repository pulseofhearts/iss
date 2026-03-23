import './globals.css';

export const metadata = {
  title: 'CircuitLab - Web Circuit Simulator',
  description: 'Modern browser-based electronics circuit simulator',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <body>{children}</body>
    </html>
  );
}
