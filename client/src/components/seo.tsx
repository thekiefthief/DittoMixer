import { Helmet } from "react-helmet-async";

interface SEOProps {
  title: string;
  description: string;
  canonical?: string;
  ogImage?: string;
  keywords?: string;
  type?: string;
}

const BASE_URL = "https://dittotumbler.com";

export function SEO({
  title,
  description,
  canonical,
  ogImage = `${BASE_URL}/og-image.png`,
  keywords,
  type = "website",
}: SEOProps) {
  const fullTitle = title.includes("DittoTumbler")
    ? title
    : `${title} | DittoTumbler`;
  const canonicalUrl = canonical
    ? `${BASE_URL}${canonical}`
    : undefined;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {keywords && <meta name="keywords" content={keywords} />}
      {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}
      <meta name="robots" content="index, follow" />

      <meta property="og:type" content={type} />
      <meta property="og:site_name" content="DittoTumbler" />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={ogImage} />
      {canonicalUrl && <meta property="og:url" content={canonicalUrl} />}

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />
    </Helmet>
  );
}
