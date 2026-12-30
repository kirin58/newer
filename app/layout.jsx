import "./globals.css";

export const metadata = {
  title: "SIAM / AFTERGLOW — คืนที่ฟ้าทั้งประเทศสว่างไสว",
  description: "ชมพลุ ASCII แบบเรียลไทม์เหนือสถานที่เด่นจากทั่วประเทศไทย",
};

export default function RootLayout({ children }) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
