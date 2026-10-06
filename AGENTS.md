<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Handle Vite preload failures once in the root shell by reloading with a session guard, because deployments can invalidate cached hashed chunks.
- Pilot-source adapter tests use mocked HTTP transport and forbid real network requests; they never persist fixtures, keeping preparation separate from production crawling.
