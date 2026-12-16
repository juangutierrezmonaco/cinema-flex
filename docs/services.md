# Outside services and their limits

Every outside service the site uses is on a free plan with limits. Each one lists what it is used for, its limit and where its usage is seen. The numbers are from December 2026: the linked pages have the current ones.

| Service | Used for | Plan and limit | Usage |
|---|---|---|---|
| Firebase Firestore | Screenings and orders | Spark (free): 50,000 reads, 20,000 writes and 20,000 deletes per day, 1 GiB stored. Past the daily quota, requests fail until the next day | [Firestore usage](https://console.firebase.google.com/project/_/firestore/usage) · [pricing](https://firebase.google.com/pricing) |
| Firebase Authentication | Anonymous visitors (from #3) | Spark: free for anonymous sign-ins | [Authentication usage](https://console.firebase.google.com/project/_/authentication/usage) |
| TMDB API | Movies, genres, cast and images | Free for non-commercial use; rate limited per IP (around 50 requests per second) | [API settings](https://www.themoviedb.org/settings/api) · [rate limiting](https://developer.themoviedb.org/docs/rate-limiting) |
| Vercel | Hosting, previews and, from #4, the TMDB proxy function | Hobby (free, non-commercial), with monthly limits on data transfer and function use | The project's Usage tab in the Vercel dashboard · [limits](https://vercel.com/docs/limits) |
| GitHub Actions | The `ci` check | Free for public repos | The repo's Actions tab |

The `/project/_/` links open the Firebase console, which asks for the project.
