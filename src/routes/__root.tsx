import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router"
import { PaperSkin } from "@/components/paper-skin"
import { AuthProvider } from "@/lib/auth/provider"
import { applyGlobalTables } from "@/lib/global"
import { LangProvider } from "@/lib/lang"
import { applyPostalRows } from "@/lib/model"
import { loadPostalTables } from "@/lib/postal-fn"

import appCss from "../styles.css?url"

const APP_NAME = "Postmark"

export const Route = createRootRoute({
  loader: () => loadPostalTables(),
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Stampedia — A Cabinet of Small Worlds" },
      {
        name: "description",
        content:
          "An interactive postal atlas: the whole world drawn, the European letter counted, and a stamp you can still design.",
      },
      { name: "theme-color", content: "#1a4d2e" },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Architects+Daughter&family=Mynerve&family=Plus+Jakarta+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&display=swap",
      },
      { rel: "manifest", href: "/__grok/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/__grok/icon-180.png" },
    ],
  }),
  component: Root,
})

function Root() {
  const data = Route.useLoaderData()
  if (data.source === "postgres") {
    applyPostalRows(data.rows)
    applyGlobalTables(data)
  }
  return (
    <html lang="en" className="antialiased" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <AuthProvider>
          <LangProvider>
            <PaperSkin />
            <Outlet />
          </LangProvider>
        </AuthProvider>
        <Scripts />
      </body>
    </html>
  )
}

void APP_NAME
