import { runTests } from "./browser.mjs";

const onTop = (s) =>
  s.commit && s.nav && s.files && s.commit[0] < s.nav[0] && s.nav[0] < s.files[0];

runTests({
  async repositories(page) {
    for (const repo of ["cli/cli", "python/cpython", "torvalds/linux"]) {
      await page.open(repo);
      await page.check(`${repo}: README above files`, onTop);
    }
    await page.check("closed top edge, 16px gap", (s) => onTop(s), 0);
    const edge = await page.eval(`(() => {
      const table = document.querySelector('[data-gh-readme-layout="files"] table');
      const readme = document.querySelector('[data-gh-readme-layout="readme"]');
      return [getComputedStyle(table).borderTopWidth, Math.round(table.getBoundingClientRect().top - readme.getBoundingClientRect().bottom)];
    })()`);
    await page.check(`edge is ${edge}`, () => edge[0] === "1px" && edge[1] === 16, 0);
    await page.size(700);
    await page.open("cli/cli");
    await page.check("narrow window", onTop);
  },

  async navigation(page) {
    const repo = "/Master3307/HomeSite";
    await page.open(repo.slice(1));
    await page.check("HomeSite", onTop);
    for (const way of ["back", "Code tab"]) {
      await page.clickLink(`nav a[href="${repo}/issues"]`, "Issues");
      await page.checkSettled("Issues: removed", (s) => s.url.endsWith("/issues") && !s.readmeMarks);
      if (way === "back") await page.back();
      else await page.clickLink(`nav a[href="${repo}"]`, "Code");
      await page.check(`${way}: restored`, onTop);
    }
    await page.menu("Toggle README above files");
    await page.check("switched off", (s) => !s.readmeMarks && s.files[0] < s.nav[0]);
    await page.menu("Toggle README above files");
    await page.check("switched on", onTop);
    for (const path of ["octocat/test-repo1", "topics/linux", "sponsors/sindresorhus"]) {
      await page.open(path);
      await page.checkSettled(`${path}: untouched`, (s) => !s.readmeMarks);
    }
  },

  async signedIn(page) {
    for (const repo of ["Master3307/HomeSite", "cli/cli"]) {
      await page.openSignedInCopy(repo);
      await page.check("is the signed-in layout", (s) => s.loaded && !s.signedOutApp);
      await page.check(`signed-in ${repo}: README above files`, onTop);
    }
  },
});
