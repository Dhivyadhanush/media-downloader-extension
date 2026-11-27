# Create an installable signed XPI

Firefox release builds and normal Zen installs expect Mozilla-signed
extensions. An unsigned XPI is not a substitute for a signed installer.

## Sign for self-distribution

1. Sign in to the [AMO Developer Hub](https://addons.mozilla.org/developers/).
   Create a Mozilla account/developer profile if needed.
2. Create API credentials at
   <https://addons.mozilla.org/developers/addon/api/key/>.
3. In a terminal opened in this project folder, set the credentials as
   environment variables. Do not commit them or paste them into chat:

   ```sh
   export WEB_EXT_API_KEY='your-AMO-JWT-issuer'
   export WEB_EXT_API_SECRET='your-AMO-JWT-secret'
   ```

4. Run:

   ```sh
   npm install
   npm run sign:unlisted
   ```

5. The signed XPI will be saved under `web-ext-artifacts/`. Install it in
   Firefox or Zen through the Add-ons Manager's **Install Add-on From File…**
   option.

These credentials are required because Mozilla performs the signing. This
project's script never writes them to a file or passes them as command-line
arguments. Clear them from the terminal when finished:

```sh
unset WEB_EXT_API_KEY WEB_EXT_API_SECRET
```

The `unlisted` channel signs the add-on for self-distribution without publishing
a public AMO listing.
