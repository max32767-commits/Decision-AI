import './globals.css';

export const metadata = {
  title: '연구과제 통합관리시스템',
  description: '연구과제 공모 · 선정 · 관리 · 마무리 통합 관리 프로세스',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
