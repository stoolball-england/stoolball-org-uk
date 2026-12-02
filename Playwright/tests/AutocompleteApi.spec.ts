import { expect, test } from "@playwright/test";

// Each autocomplete API requires a search term, and most also require a parameter that limits the query, so that an
// anonymous request cannot ask for every record at once. Without them the API returns 400 Bad Request without
// querying the database.
test.describe("Autocomplete APIs", { tag: "@Production" }, () => {
  const endpoints: {
    path: string;
    filter?: { name: string; invalid: string };
    valid: string;
  }[] = [
    {
      path: "/api/players/autocomplete",
      filter: { name: "teams", invalid: "not-a-guid" },
      valid: "?teams=00000000-0000-0000-0000-000000000000",
    },
    {
      path: "/api/teams/autocomplete",
      filter: { name: "teamType", invalid: "NotATeamType" },
      valid: "?teamType=Regular",
    },
    {
      path: "/api/seasons/autocomplete",
      filter: { name: "matchType", invalid: "NotAMatchType" },
      valid: "?matchType=FriendlyMatch",
    },
    {
      path: "/api/locations/autocomplete",
      valid: "?",
    },
  ];

  for (const endpoint of endpoints) {
    const filter = endpoint.filter;
    if (filter) {
      test(`${endpoint.path} returns 400 without ${filter.name}`, async ({
        request,
      }) => {
        const response = await request.get(`${endpoint.path}?query=a`);
        expect(response.status()).toBe(400);
      });

      test(`${endpoint.path} returns 400 if ${filter.name} is not valid`, async ({
        request,
      }) => {
        const response = await request.get(
          `${endpoint.path}?query=a&${filter.name}=${filter.invalid}`,
        );
        expect(response.status()).toBe(400);
      });
    }

    test(`${endpoint.path} returns 400 without query`, async ({ request }) => {
      const response = await request.get(`${endpoint.path}${endpoint.valid}`);
      expect(response.status()).toBe(400);
    });

    test(`${endpoint.path} returns 400 if query is only whitespace`, async ({
      request,
    }) => {
      const response = await request.get(
        `${endpoint.path}${endpoint.valid}&query=%20%09`,
      );
      expect(response.status()).toBe(400);
    });

    test(`${endpoint.path} returns suggestions with a query${filter ? ` and ${filter.name}` : ""}`, async ({
      request,
    }) => {
      const response = await request.get(
        `${endpoint.path}${endpoint.valid}&query=a`,
      );
      expect(response.status()).toBe(200);
      expect(Array.isArray((await response.json()).suggestions)).toBeTruthy();
    });
  }

  test("/api/locations/map does not require a query", async ({ request }) => {
    const response = await request.get("/api/locations/map");
    expect(response.status()).toBe(200);
  });
});
