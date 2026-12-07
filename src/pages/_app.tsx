import type { AppProps } from "next/app";
import Head from "next/head";
import "../styles/globals.css";

const TITLE = "Treemap — zoomable hierarchy explorer";
const DESCRIPTION =
  "A dependency-free, squarified, zoomable treemap for React. Explore the demos or drop in your own JSON or CSV.";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        <title>{TITLE}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content={DESCRIPTION} />
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content={DESCRIPTION} />
        <meta property="og:type" content="website" />
        <meta name="theme-color" content="#f6f7f9" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#0f1115" media="(prefers-color-scheme: dark)" />
        <link rel="icon" href={`${process.env.NEXT_PUBLIC_BASE_PATH}/favicon.svg`} type="image/svg+xml" />
      </Head>
      <Component {...pageProps} />
    </>
  );
}
