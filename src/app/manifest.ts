import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Personal Flex Basquete",
    short_name: "Personal Flex",
    description: "Pacotes de aulas particulares de basquete, no seu ritmo.",
    start_url: "/",
    display: "standalone",
    background_color: "#09090b",
    theme_color: "#09090b",
    lang: "pt-BR",
  };
}
