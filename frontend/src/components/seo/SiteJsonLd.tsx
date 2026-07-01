import { buildOrganizationJsonLd, buildWebSiteJsonLd } from "@/lib/site";

export default function SiteJsonLd() {
  const schemas = [buildOrganizationJsonLd(), buildWebSiteJsonLd()];

  return (
    <>
      {schemas.map((schema, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
    </>
  );
}
