import "./globals.css";

export const metadata = {
  title: "SIAM / AFTERGLOW — คืนที่ท้องฟ้าสว่างไสว",
  description: "ชมพลุ ASCII แบบเรียลไทม์เหนือสะพานและแม่น้ำยามค่ำคืน",
};

export default function RootLayout({ children }) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
