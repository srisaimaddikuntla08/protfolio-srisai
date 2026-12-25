import { expect, test, type Page } from '@playwright/test';

const FORBIDDEN_IN_PAGE = [
  'omabuddy',
  'wiucon',
  'linux-utils',
  'Distributed_filesystem',
  'camunda-helm-charts',
  'Locator',
  'Klimart',
  'NexusPay',
  'dbNexusgenie',
  'Axiom',
  'chshgmart',
  'Premchand',
  'prem913',
  'premchandmaddikuntla87@gmail.com',
  'Deutsche Bank',
  'GE Healthcare',
  'NIT Raipur',
  '8.87 CPI',
  'Credly',
  'Google Cloud Skills',
  'HiveMind',
  'FinCoach AI',
  'Spendly',
  'Electronic Health Recorder',
  'Notistic',
  'Blogger',
  'custom-api-gateway',
  'Kafka',
  'Redis',
  'Spring AI',
  'Kubernetes',
  '7013202225',
  'LET’S BUILD',
  'Scroll to descend',
  'Booting portfolio',
  'Portfolio 2026',
  'Private repository',
  'Selected work',
  'Selected recognition',
  'Roles and selected work',
  'Verified numbers from my resume',
  'What I work with',
  'Education & numbers',
  'BFF',
];

function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

test.describe('portfolio content and interactions', () => {
  test('renders the resume-grounded sections without removed content', async ({ page, context }) => {
    const errors = trackErrors(page);
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/', { waitUntil: 'networkidle' });

    await expect(page).toHaveTitle('Srisai Maddikuntla · Software Engineer');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'brass');
    await expect(page.locator('.preloader')).toHaveCount(0);
    await expect(page.locator('#hero')).toHaveClass(/field-ready/);

    await expect(page.locator('.panel')).toHaveCount(7);
    await expect(page.locator('.ach-row')).toHaveCount(3);
    await expect(page.locator('#experience')).toHaveCount(0);
    await expect(page.locator('.xp-card')).toHaveCount(0);
    await expect(page.locator('.skill-tile')).toHaveCount(4);
    await expect(page.locator('.xp-stat')).toHaveCount(0);
    await expect(page.locator('.edu-metric')).toHaveCount(0);
    await expect(page.locator('.stats-grid')).toHaveCount(0);
    await expect(page.locator('.section-bar')).toHaveCount(6);
    await expect(page.locator('.section-bar span:nth-child(2)')).toHaveCount(0);

    const sectionIds = await page.locator('main > section').evaluateAll((els) => els.map((el) => el.id));
    expect(sectionIds).toEqual(['hero', 'about', 'achievements', 'skills', 'work', 'education', 'contact']);

    const barLabels = await page.locator('.section-bar').allInnerTexts();
    expect(barLabels.map((label) => label.trim().toUpperCase())).toEqual([
      '01 / SUMMARY',
      '02 / COURSES & CERTIFICATES',
      '03 / TOOLKIT',
      '04 / PROJECTS',
      '05 / EDUCATION',
      '06 / CONTACT',
    ]);

    await expect(page.locator('#achievements [data-open-project]')).toHaveCount(0);
    for (const course of [
      'The Complete 2024 Web Development Bootcamp',
      'The Complete ReactJs Course - Basics to Advanced',
      'JavaScript from Basics to Advanced',
    ]) {
      await expect(page.locator('#achievements')).toContainText(course);
    }
    const certLinks = page.locator('#achievements .ach-row a');
    await expect(certLinks).toHaveCount(3);
    for (let i = 0; i < 3; i++) {
      await expect(certLinks.nth(i)).toContainText('Certificate');
      await expect(certLinks.nth(i)).toHaveAttribute('target', '_blank');
    }

    await expect(page.locator('#education-title')).toHaveText('Education.');
    await expect(page.locator('.edu-strip')).toContainText('Malla Reddy Institute of Technology and Science');
    await expect(page.locator('.edu-strip')).toContainText('2021 – 2025');
    await expect(page.locator('.edu-strip')).toContainText('Tejas Junior College');
    await expect(page.locator('.edu-strip')).toContainText('2019 – 2021');
    await expect(page.locator('.edu-strip')).not.toContainText('CPI');
    await expect(page.locator('.panel-metric')).toHaveCount(0);

    const panelTitles = await page.locator('.panel h3').allTextContents();
    for (const name of [
      'AIWebBuilder',
      'Banking Transaction System',
      'FitnessTracker API',
      'Habit Tracker',
      'MyStay',
      'Blog Platform',
      'Real-Time Chat App',
    ]) {
      expect(panelTitles.join(' ')).toContain(name);
    }

    const bodyText = await page.locator('body').innerText();
    for (const term of FORBIDDEN_IN_PAGE) {
      expect(bodyText).not.toContain(term);
    }

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);

    // default generated cover artwork is rendered on every project panel
    await expect(page.locator('.panel-art svg')).toHaveCount(7);

    // hero side lines
    await expect(page.locator('.hero-topline')).toContainText('Software engineer · India');
    await expect(page.locator('.hero-topline')).toContainText('Open to software engineering roles');
    await expect(page.locator('.hero-statement')).toContainText(
      'I build React, TypeScript, and Spring Boot web applications.',
    );

    const resumeUrl = '/Srisai_Maddikuntla_Resume.pdf';
    await expect(page.locator('.hero-actions a')).toHaveCount(2);
    await expect(page.locator('.hero-actions a').nth(0)).toContainText("Let's connect");
    await expect(page.locator('.hero-actions a').nth(0)).toHaveAttribute('href', '#contact');
    await expect(page.locator('.hero-actions a').nth(1)).toContainText('Resume');
    await expect(page.locator('.hero-actions a').nth(1)).toHaveAttribute('href', resumeUrl);
    await expect(page.locator('.hero-actions a').nth(1)).toHaveAttribute('target', '_blank');
    await expect(page.locator('.hero-links a')).toHaveCount(3);
    for (const label of ['GitHub', 'LinkedIn', 'LeetCode']) {
      await expect(page.locator('.hero-links a', { hasText: label })).toHaveCount(1);
    }
    await expect(page.locator('.hero-links a', { hasText: 'Resume' })).toHaveCount(0);
    await expect(page.locator('.contact-links a')).toHaveCount(3);
    for (const label of ['GitHub', 'LinkedIn', 'LeetCode']) {
      await expect(page.locator('.contact-links a', { hasText: label })).toHaveCount(1);
    }
    await expect(page.locator('.contact-links a', { hasText: 'Resume' })).toHaveCount(0);
    const contactResume = page.locator('.contact-direct a.magnetic');
    await expect(contactResume).toHaveCount(1);
    await expect(contactResume).toContainText('Resume');
    await expect(contactResume).toHaveAttribute('href', resumeUrl);
    await expect(contactResume).toHaveAttribute('target', '_blank');

    await expect(page.locator('.contact-form')).toHaveCount(1);
    await expect(page.locator('label[for="contact-name"]')).toBeVisible();
    await expect(page.locator('label[for="contact-email"]')).toBeVisible();
    await expect(page.locator('label[for="contact-message"]')).toBeVisible();
    await expect(page.locator('#contact-website')).toHaveCount(1);
    await expect(page.locator('#contact-website')).toHaveAttribute('tabindex', '-1');
    await expect(page.locator('.contact-form-note')).toContainText('used only to reply to this message');

    expect(errors).toEqual([]);
  });

  test('contact form validates, submits, and handles failures', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('/', { waitUntil: 'networkidle' });

    let requests = 0;
    let mode: 'ok' | 'fail' = 'ok';
    await page.route('**/api/contact', async (route) => {
      requests += 1;
      if (mode === 'fail') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: false, error: 'Could not send' }),
        });
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 400));
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true }),
      });
    });

    await page.evaluate(() => {
      document.getElementById('contact')?.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
    await page.waitForTimeout(300);

    const form = page.locator('.contact-form');
    const submit = form.locator('button[type="submit"]');

    await submit.click();
    await expect(form.locator('.contact-field-error')).toHaveCount(3);
    expect(requests).toBe(0);

    await form.locator('#contact-name').fill('Ada Lovelace');
    await form.locator('#contact-email').fill('not-an-email');
    await form.locator('#contact-message').fill('Hello there, this is a test message.');
    await submit.click();
    await expect(form.locator('.contact-field-error')).toHaveCount(1);
    await expect(form.locator('#contact-email-error')).toBeVisible();
    expect(requests).toBe(0);

    await form.locator('#contact-email').fill('ada@example.com');
    await submit.click();
    await expect(submit).toBeDisabled();
    await expect(form.locator('.contact-form-status--success')).toContainText('Message sent.');
    expect(requests).toBe(1);
    await expect(form.locator('#contact-name')).toHaveValue('');
    await expect(form.locator('#contact-email')).toHaveValue('');
    await expect(form.locator('#contact-message')).toHaveValue('');

    mode = 'fail';
    await form.locator('#contact-name').fill('Grace Hopper');
    await form.locator('#contact-email').fill('grace@example.com');
    await form.locator('#contact-message').fill('Checking the error fallback path.');
    await submit.click();
    await expect(form.locator('.contact-form-status--error')).toContainText('Could not send your message');
    await expect(form.locator('.contact-form-status--error a')).toHaveAttribute(
      'href',
      'mailto:srisaimaddikuntla801@gmail.com',
    );
    expect(requests).toBe(2);

    expect(errors).toEqual([]);
  });

  test('contact API rejects invalid payloads and ignores honeypot or too-fast submissions', async ({
    request,
  }) => {
    const invalid = await request.post('/api/contact', {
      headers: { 'x-forwarded-for': '203.0.113.10' },
      data: { name: '', email: 'bad', message: 'short', website: '', startedAt: Date.now() - 5000 },
    });
    expect(invalid.status()).toBe(422);

    const malformed = await request.post('/api/contact', {
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.11' },
      data: '{bad',
    });
    expect(malformed.status()).toBe(400);

    const honeypot = await request.post('/api/contact', {
      headers: { 'x-forwarded-for': '203.0.113.12' },
      data: {
        name: 'Spam Bot',
        email: 'bot@example.com',
        message: 'This is a spam message that should not be sent.',
        website: 'https://spam.example',
        startedAt: Date.now() - 5000,
      },
    });
    expect(honeypot.status()).toBe(200);
    expect(await honeypot.json()).toEqual({ ok: true });

    const tooFast = await request.post('/api/contact', {
      headers: { 'x-forwarded-for': '203.0.113.13' },
      data: {
        name: 'Fast Human',
        email: 'fast@example.com',
        message: 'This is a valid length message sent too quickly.',
        website: '',
        startedAt: Date.now(),
      },
    });
    expect(tooFast.status()).toBe(422);

    const rateStatuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      const response = await request.post('/api/contact', {
        headers: { 'x-forwarded-for': '203.0.113.77' },
        data: { name: '', email: 'bad', message: 'short', website: '', startedAt: Date.now() - 5000 },
      });
      rateStatuses.push(response.status());
    }
    expect(rateStatuses.slice(0, 5)).toEqual([422, 422, 422, 422, 422]);
    expect(rateStatuses[5]).toBe(429);
  });

  test('preview card, project dialog, URL sync, and deep links work', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    await page.evaluate(() => {
      const el = document.getElementById('work');
      if (el) window.scrollTo({ top: el.offsetTop + 40, behavior: 'instant' });
    });
    await page.waitForTimeout(500);

    await page.mouse.move(500, 460, { steps: 6 });
    await expect(page.locator('.preview-card')).toHaveClass(/is-active/);
    await expect(page.locator('.preview-card')).toContainText('AIWebBuilder');

    await page.locator('.panel').first().locator('[data-open-project]').click();
    const dialog = page.locator('.dossier-dialog');
    await expect(dialog).toHaveJSProperty('open', true);
    await expect(page.locator('#dossier-title')).toHaveText('AIWebBuilder');
    await expect(page).toHaveURL(/\?project=aiwebbuilder$/);
    await expect(page.locator('.dossier-meta')).toContainText('Type');
    await expect(page.locator('.dossier-meta')).not.toContainText('Role');
    await expect(page.locator('.dossier-meta')).not.toContainText('Team');
    await expect(page.locator('.dossier-art svg')).toHaveCount(1);

    await page.keyboard.press('Escape');
    await expect(dialog).toHaveJSProperty('open', false);
    await page.waitForTimeout(300);
    await expect(page).not.toHaveURL(/project=/);
    await expect(page.locator('.panel').first().locator('[data-open-project]')).toBeFocused();

    await page.goto('/?project=aiwebbuilder', { waitUntil: 'networkidle' });
    await expect(dialog).toHaveJSProperty('open', true);
    await expect(page.locator('#dossier-title')).toHaveText('AIWebBuilder');
    await expect(page.locator('.dossier-nolink')).toHaveCount(0);
    await expect(page.locator('.dossier-links a')).toHaveCount(2);
    await expect(page.locator('.dossier-links a', { hasText: 'Live Demo' })).toHaveAttribute(
      'href',
      'https://web-ai-builder-aztg.vercel.app/',
    );
    await expect(page.locator('.dossier-links a', { hasText: 'GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/srisaimaddikuntla08/web-AI-BUILDER',
    );
    await page.locator('[data-dossier-next]').click();
    await expect(page.locator('#dossier-title')).toHaveText('Banking Transaction System');
    await expect(page).toHaveURL(/\?project=banking-transaction-system$/);
    await expect(page.locator('.dossier-links a')).toHaveCount(1);
    await page.locator('.dossier-close').click();
    await expect(dialog).toHaveJSProperty('open', false);
    await expect(page).not.toHaveURL(/project=/);

    await expect(page.locator('#achievements [data-open-project]')).toHaveCount(0);

    expect(errors).toEqual([]);
  });

  test('dossier renders rich sections, cycles with replaceState, resets scroll, and keeps focus', async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);

    await page.evaluate(() => {
      const el = document.getElementById('work');
      if (el) window.scrollTo({ top: el.offsetTop + 40, behavior: 'instant' });
    });
    await page.waitForTimeout(400);

    const firstOpen = page.locator('.panel').first().locator('[data-open-project]');
    await firstOpen.click();

    const dialog = page.locator('.dossier-dialog');
    const scroller = page.locator('.dossier-scroll');
    const bar = page.locator('.dossier-bar');
    const prevBtn = page.locator('[data-dossier-prev]');
    const nextBtn = page.locator('[data-dossier-next]');

    await expect(dialog).toHaveJSProperty('open', true);
    await expect(page.locator('#dossier-title')).toHaveText('AIWebBuilder');
    await expect(bar).toContainText('01 / 07');
    await expect(page.locator('.dossier-meta')).toContainText('Type');
    await expect(page.locator('.dossier-meta')).not.toContainText('Role');
    await expect(page.locator('.dossier-meta')).not.toContainText('Team');
    await expect(page.locator('.dossier-metric')).toHaveCount(0);
    await expect(page.locator('.dossier-sections')).toBeVisible();
    await expect(page.locator('#dossier-overview-heading')).toBeVisible();
    await expect(page.locator('#dossier-arch-heading')).toBeVisible();
    await expect(page.locator('#dossier-highlights-heading')).toBeVisible();
    await expect(page.locator('#dossier-challenges-heading')).toBeVisible();
    await expect(page.locator('#dossier-outcomes-heading')).toBeVisible();
    expect(await page.locator('.dossier-arch-step').count()).toBeGreaterThan(0);
    expect(await page.locator('.dossier-challenge-card').count()).toBeGreaterThan(0);
    expect(await page.locator('.dossier-chips li').count()).toBeGreaterThan(0);

    const historyLenAfterOpen = await page.evaluate(() => window.history.length);

    // wait for entrance animation to settle before measuring sticky bar geometry
    await scroller.evaluate(async (el) => {
      await Promise.all(el.getAnimations().map((animation) => animation.finished));
    });

    // sticky bar remains visible when scrolled
    await scroller.evaluate((el) => {
      el.scrollTop = 360;
    });
    await expect.poll(async () => scroller.evaluate((el) => el.scrollTop)).toBeGreaterThan(200);
    const barVisibility = await page.evaluate(() => {
      const dialogRect = document.querySelector('.dossier-dialog')?.getBoundingClientRect();
      const barRect = document.querySelector('.dossier-bar')?.getBoundingClientRect();
      if (!dialogRect || !barRect) return null;
      return {
        dialogTop: dialogRect.top,
        barTop: barRect.top,
        barBottom: barRect.bottom,
      };
    });
    expect(barVisibility).not.toBeNull();
    expect(barVisibility!.barTop).toBeGreaterThanOrEqual(barVisibility!.dialogTop - 2);
    expect(barVisibility!.barTop).toBeLessThanOrEqual(barVisibility!.dialogTop + 6);
    expect(barVisibility!.barBottom).toBeGreaterThan(barVisibility!.dialogTop);

    // Next button switches via replaceState, resets scroll, and keeps focus on Next button
    await nextBtn.click();
    await expect(page.locator('#dossier-title')).toHaveText('Banking Transaction System');
    await expect(page).toHaveURL(/\?project=banking-transaction-system$/);
    expect(await page.evaluate(() => window.history.length)).toBe(historyLenAfterOpen);
    expect(await scroller.evaluate((el) => el.scrollTop)).toBe(0);
    await expect(nextBtn).toBeFocused();

    // Scroll again, then Prev button wraps cleanly back to AIWebBuilder and keeps focus on Prev button
    await scroller.evaluate((el) => {
      el.scrollTop = 320;
    });
    await prevBtn.click();
    await expect(page.locator('#dossier-title')).toHaveText('AIWebBuilder');
    await expect(page).toHaveURL(/\?project=aiwebbuilder$/);
    expect(await scroller.evaluate((el) => el.scrollTop)).toBe(0);
    await expect(prevBtn).toBeFocused();

    // ArrowLeft wraps from 01 to 07 (Real-Time Chat App) and renders rich sections
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#dossier-title')).toHaveText('Real-Time Chat App');
    await expect(bar).toContainText('07 / 07');
    await expect(page).toHaveURL(/\?project=real-time-chat-app$/);
    await expect(page.locator('.dossier-sections')).toBeVisible();
    await expect(page.locator('#dossier-overview-heading')).toBeVisible();

    // ArrowRight wraps back to 01 (AIWebBuilder)
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#dossier-title')).toHaveText('AIWebBuilder');
    await expect(bar).toContainText('01 / 07');

    // Footer pager navigates and resets scroll without losing focus
    await scroller.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    const footerNext = page.locator('.dossier-pager-btn--next');
    await footerNext.click();
    await expect(page.locator('#dossier-title')).toHaveText('Banking Transaction System');
    expect(await scroller.evaluate((el) => el.scrollTop)).toBe(0);
    await expect(footerNext).toBeFocused();

    // Deep-linked Banking Transaction System renders rich sections
    await page.goto('/?project=banking-transaction-system', { waitUntil: 'networkidle' });
    await expect(dialog).toHaveJSProperty('open', true);
    await expect(page.locator('#dossier-title')).toHaveText('Banking Transaction System');
    await expect(page.locator('.dossier-sections')).toBeVisible();
    await expect(page.locator('.dossier-metric')).toHaveCount(0);
    await expect(page.locator('#dossier-arch-heading')).toBeVisible();
    await expect(page.locator('.dossier-meta')).not.toContainText('Role');

    // FitnessTracker API omits architecture, challenges, and outcomes, so the heading shows Stack Breakdown
    await page.goto('/?project=fitnesstracker-api', { waitUntil: 'networkidle' });
    await expect(dialog).toHaveJSProperty('open', true);
    await expect(page.locator('#dossier-title')).toHaveText('FitnessTracker API');
    await expect(page.locator('#dossier-outcomes-heading')).toHaveText('Stack Breakdown');
    await expect(page.locator('#dossier-arch-heading')).toHaveCount(0);
    await expect(page.locator('#dossier-challenges-heading')).toHaveCount(0);

    // Return to rail flow and verify Escape exits cleanly without stepping through switched projects
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.evaluate(() => {
      const el = document.getElementById('work');
      if (el) window.scrollTo({ top: el.offsetTop + 40, behavior: 'instant' });
    });
    await page.waitForTimeout(300);
    await firstOpen.click();
    await expect(page).toHaveURL(/\?project=aiwebbuilder$/);
    await nextBtn.click();
    await expect(page).toHaveURL(/\?project=banking-transaction-system$/);
    await nextBtn.click();
    await expect(page).toHaveURL(/\?project=fitnesstracker-api$/);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveJSProperty('open', false);
    await page.waitForTimeout(300);
    await expect(page).not.toHaveURL(/project=/);
    await expect(firstOpen).toBeFocused();

    expect(errors).toEqual([]);
  });

  test('index menu, theme switching, and copy email work', async ({ page, context }) => {
    const errors = trackErrors(page);
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/', { waitUntil: 'networkidle' });

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'brass');
    await expect(page.locator('.hud-menu-btn')).toBeVisible();

    await page.locator('.hud-menu-btn').click();
    const menu = page.locator('#index-menu');
    await expect(menu).toHaveJSProperty('open', true);
    await expect(menu.locator('.menu-links a')).toHaveCount(6);
    const navHrefs = await menu
      .locator('.menu-links a')
      .evaluateAll((els) => els.map((el) => el.getAttribute('href')));
    expect(navHrefs).toEqual(['#about', '#achievements', '#skills', '#work', '#education', '#contact']);
    await expect(page.locator('.theme-btn', { hasText: 'Brass' })).toHaveAttribute('aria-pressed', 'true');

    await page.locator('.theme-btn', { hasText: 'Chorus' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'chorus');
    expect(await page.evaluate(() => localStorage.getItem('v1-theme'))).toBe('chorus');

    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'chorus');

    await page.locator('.hud-menu-btn').click();
    await expect(page.locator('.theme-btn', { hasText: 'Chorus' })).toHaveAttribute('aria-pressed', 'true');
    await page.locator('.theme-btn', { hasText: 'Brass' }).click();
    await page.keyboard.press('Escape');
    await expect(menu).toHaveJSProperty('open', false);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'brass');
    expect(await page.evaluate(() => localStorage.getItem('v1-theme'))).toBe('brass');

    await page.evaluate(() => {
      const el = document.getElementById('contact');
      if (el) window.scrollTo({ top: el.offsetTop, behavior: 'instant' });
    });
    await page.locator('.copy-btn').click();
    await expect(page.locator('.copy-btn')).toContainText('Copied');
    await expect(page.locator('.toast')).toHaveClass(/is-visible/);
    await expect(page.locator('.toast')).toContainText('Email copied');

    expect(errors).toEqual([]);
  });

  test('keyboard path: menu, dialog, and focus restore', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    await page.locator('.hud-menu-btn').focus();
    await page.keyboard.press('Enter');
    const menu = page.locator('#index-menu');
    await expect(menu).toHaveJSProperty('open', true);
    await page.keyboard.press('Escape');
    await expect(menu).toHaveJSProperty('open', false);

    await page.evaluate(() => {
      const el = document.getElementById('work');
      if (el) window.scrollTo({ top: el.offsetTop + 40, behavior: 'instant' });
    });
    await page.waitForTimeout(400);

    const openBtn = page.locator('.panel').first().locator('[data-open-project]');
    await openBtn.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.dossier-dialog')).toHaveJSProperty('open', true);
    await page.keyboard.press('Escape');
    await expect(page.locator('.dossier-dialog')).toHaveJSProperty('open', false);
    await page.waitForTimeout(250);
    await expect(openBtn).toBeFocused();
  });
});

test.describe('responsive and fallback modes', () => {
  test('mobile layout uses the static rail and opens the dossier', async ({ page }) => {
    const errors = trackErrors(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'networkidle' });

    await expect(page.locator('#work')).toHaveClass(/is-static/);
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);

    await page.evaluate(() => {
      const el = document.getElementById('work');
      if (el) window.scrollTo({ top: el.offsetTop + 60, behavior: 'instant' });
    });
    await page.waitForTimeout(500);
    await page.locator('.panel').first().locator('[data-open-project]').click();
    await expect(page.locator('.dossier-dialog')).toHaveJSProperty('open', true);
    await expect(page.locator('.dossier-sections')).toBeVisible();
    await page.locator('.dossier-scroll').evaluate(async (el) => {
      await Promise.all(el.getAnimations().map((animation) => animation.finished));
    });
    const dossierOverflow = await page.evaluate(() => {
      const dialog = document.querySelector('.dossier-dialog');
      const scroller = document.querySelector('.dossier-scroll');
      return {
        docScroll: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        dialogScroll: dialog ? dialog.scrollWidth : 0,
        dialogClient: dialog ? dialog.clientWidth : 0,
        scrollerScroll: scroller ? scroller.scrollWidth : 0,
        scrollerClient: scroller ? scroller.clientWidth : 0,
        barHeights: [
          '.dossier-nav-btn[data-dossier-prev]',
          '.dossier-nav-btn[data-dossier-next]',
          '.dossier-close',
        ].map((sel) => Math.round(document.querySelector(sel)?.getBoundingClientRect().height ?? 0)),
      };
    });
    expect(dossierOverflow.docScroll).toBeLessThanOrEqual(dossierOverflow.innerWidth);
    expect(dossierOverflow.dialogScroll).toBeLessThanOrEqual(dossierOverflow.dialogClient);
    expect(dossierOverflow.scrollerScroll).toBeLessThanOrEqual(dossierOverflow.scrollerClient);
    for (const h of dossierOverflow.barHeights) {
      expect(h).toBeGreaterThanOrEqual(44);
    }
    await page.locator('.dossier-close').click();
    await expect(page.locator('.dossier-dialog')).toHaveJSProperty('open', false);

    expect(errors).toEqual([]);
  });

  test('reduced motion renders content instantly with static effects', async ({ page }) => {
    const errors = trackErrors(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveClass(/is-ready/);
    await expect(page.locator('#hero')).toHaveClass(/field-ready/);
    await expect(page.locator('.preloader')).toHaveCount(0);
    const heroHeight = await page.locator('#hero').evaluate((el) => el.getBoundingClientRect().height);
    expect(heroHeight).toBeLessThanOrEqual(920);
    await expect(page.locator('#work')).toHaveClass(/is-static/);

    await page.locator('.panel').first().locator('[data-open-project]').click();
    await expect(page.locator('.dossier-dialog')).toHaveJSProperty('open', true);
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });

  test('no WebGL falls back without breaking content', async ({ page }) => {
    const errors = trackErrors(page);
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        type: string,
        ...args: unknown[]
      ) {
        if (type === 'webgl2' || type === 'webgl') return null;
        return (original as (...a: unknown[]) => RenderingContext | null).call(this, type, ...args);
      } as typeof HTMLCanvasElement.prototype.getContext;
    });
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('#hero')).toHaveClass(/field-fallback/);
    await expect(page.locator('#hero-title')).toContainText('SRISAI');
    await expect(page.locator('.panel')).toHaveCount(7);
    expect(errors).toEqual([]);
  });

  test('no JavaScript still renders the full content', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/', { waitUntil: 'load' });
    await expect(page.locator('#hero-title')).toContainText('SRISAI');
    await expect(page.locator('.summary-title')).toContainText('2025 B.Tech graduate');
    await expect(page.locator('.panel')).toHaveCount(7);
    await expect(page.locator('.ach-row')).toHaveCount(3);
    await expect(page.locator('#experience')).toHaveCount(0);
    await expect(page.locator('.xp-card')).toHaveCount(0);
    await expect(page.locator('.skill-tile')).toHaveCount(4);
    await expect(page.locator('.xp-stat')).toHaveCount(0);
    await expect(page.locator('.edu-metric')).toHaveCount(0);
    await expect(page.locator('.stats-grid')).toHaveCount(0);
    await expect(page.locator('.preloader')).toHaveCount(0);
    await expect(page.locator('#education-title')).toHaveText('Education.');
    await expect(page.locator('.edu-strip')).toContainText('Malla Reddy Institute of Technology and Science');
    await expect(page.locator('.edu-strip')).toContainText('2021 – 2025');
    await expect(page.locator('.edu-strip')).not.toContainText('CPI');
    await expect(page.locator('.section-bar')).toHaveCount(6);
    await expect(page.locator('.section-bar span:nth-child(2)')).toHaveCount(0);
    await expect(page.locator('.contact-form')).toHaveCount(1);
    await expect(page.locator('#contact-name')).toBeVisible();
    await expect(page.locator('.contact-mail')).toContainText('srisaimaddikuntla801@gmail.com');
    await expect(page.locator('.contact-links a')).toHaveCount(3);
    await context.close();
  });
});
