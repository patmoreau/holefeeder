import { expect, test } from '@playwright/test';
import { signedOut } from './support/auth';

test.describe('Favicon', () => {
  test('ShouldShowTheOrangeBrandTileInTheBrowserTab', async ({ page }) => {
    await signedOut(page);
    await page.goto('/welcome');

    const icons = await page.locator('link[rel="icon"]').evaluateAll((links) =>
      Promise.all(
        links.map(async (link) => {
          const image = new Image();
          image.src = (link as HTMLLinkElement).href;
          await image.decode();
          const canvas = document.createElement('canvas');
          canvas.width = 32;
          canvas.height = 32;
          const context = canvas.getContext('2d')!;
          context.drawImage(image, 0, 0, 32, 32);
          return { href: link.getAttribute('href'), color: Array.from(context.getImageData(16, 2, 1, 1).data) };
        })
      )
    );

    const brandOrange = [255, 141, 40, 255];
    expect(icons).toEqual([
      { href: '/favicon.ico', color: brandOrange },
      { href: '/favicon.svg', color: brandOrange },
    ]);
  });
});
