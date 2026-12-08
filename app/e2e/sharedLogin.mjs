import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const browsers = fileURLToPath(new URL('../.playwright-browsers', import.meta.url));
if (!process.env.PLAYWRIGHT_BROWSERS_PATH && existsSync(browsers)) process.env.PLAYWRIGHT_BROWSERS_PATH = browsers;
const {chromium, expect} = await import('@playwright/test');
const browser = await chromium.launch();
const url = new URL(process.env.SHARED_LOGIN_URL ?? 'http://localhost:5173/londoner/');
url.hash = 'roulette';
const savedKey = 'londoner.sharedLogin';
const password = 'isolated-ui-test-password';
const browserErrors = [];

async function setup(options = {}) {
  const context = await browser.newContext({serviceWorkers: 'block', ...options});
  const mock = {access: 'ok', list: 'ok', calls: []};
  await context.route('https://**/rest/v1/rpc/**', route => {
    const rpc = new URL(route.request().url()).pathname.split('/').at(-1);
    mock.calls.push({rpc, body: route.request().postDataJSON()});
    const outcome = rpc === 'londoner_check_access' ? mock.access : mock.list;
    if (outcome === 'network') return route.abort('internetdisconnected');
    const successBody = rpc === 'londoner_check_access' ? 'true' : '[]';
    const status = typeof outcome === 'number' ? outcome : 200;
    const body = outcome === 'reject' ? 'false' : outcome === 'malformed' || status !== 200 ? '{}' : successBody;
    return route.fulfill({status, body, contentType: 'application/json'});
  });
  const page = await context.newPage();
  page.on('pageerror', error => browserErrors.push(error.message));
  await page.goto(url.href);
  const frame = page.frameLocator('#londoner-viewport');
  const online = frame.getByRole('button', {name: '账户与退出', exact: true});
  const emergency = frame.getByRole('button', {name: '本机应急模式与退出', exact: true});
  const loginButton = frame.locator('.top-stats-user-area');
  const savedLogin = () => frame.locator('body').evaluate((_body, key) => localStorage.getItem(key), savedKey);
  async function fillLogin(username, secret) {
    await frame.getByLabel('用户名', {exact: true}).fill(username);
    await frame.getByLabel('密码', {exact: true}).fill(secret);
  }
  async function submit(label = '登录') {
    await frame.getByRole('dialog').getByRole('button', {name: label, exact: true}).click();
  }
  async function login(username, secret = password, label = '登录') {
    await loginButton.click();
    await fillLogin(username, secret);
    await submit(label);
  }
  async function dismiss(text) {
    const dialog = frame.getByRole('dialog').filter({hasText: text});
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', {name: '确定', exact: true}).click();
  }
  return {context, page, frame, mock, online, emergency, loginButton, login, fillLogin, submit, dismiss, savedLogin};
}

try {
  const firstDevice = await setup({viewport: {width: 412, height: 915}, isMobile: true, hasTouch: true});
  firstDevice.mock.access = 'network';
  await firstDevice.login('ybh', 'ybh', '应急登录');
  await firstDevice.dismiss('已进入本机应急模式');
  await expect(firstDevice.emergency).toBeVisible();
  assert.equal(await firstDevice.savedLogin(), null);
  assert.deepEqual(firstDevice.mock.calls, [{rpc: 'londoner_check_access', body: {p_username: '', p_password: ''}}]);
  await firstDevice.frame.getByRole('button', {name: '智能', exact: true}).first().click();
  await expect(firstDevice.frame.getByLabel('智能明细', {exact: true})).toBeVisible();
  await firstDevice.frame.locator('.prediction-screen .close-button').click();
  await firstDevice.frame.getByRole('button', {name: '数据', exact: true}).first().click();
  await firstDevice.frame.getByRole('button', {name: '共享数据', exact: true}).click();
  for (const name of ['删除', '刷新', '上传当前', '导入本地']) {
    await expect(firstDevice.frame.getByRole('button', {name, exact: true})).toBeDisabled();
  }
  await firstDevice.frame.getByRole('button', {name: '临时数据', exact: true}).click();
  await expect(firstDevice.frame.getByRole('button', {name: '导入当前', exact: true})).toBeDisabled();
  assert.equal(firstDevice.mock.calls.length, 1);
  firstDevice.mock.access = 'ok';
  await firstDevice.frame.getByRole('button', {name: '连接共享库', exact: true}).click();
  await firstDevice.fillLogin('ybh', password);
  await firstDevice.submit();
  await expect(firstDevice.online).toBeVisible();
  await expect.poll(() => firstDevice.mock.calls.map(call => call.rpc)).toEqual(['londoner_check_access', 'londoner_check_access', 'londoner_list_sessions']);
  assert.deepEqual(firstDevice.mock.calls[1].body, {p_username: 'ybh', p_password: password});
  await firstDevice.context.close();

  const rejected = await setup();
  rejected.mock.access = 'network';
  await rejected.login('ybh', 'wrong-password', '应急登录');
  await rejected.dismiss('应急用户名或密码不正确');
  await rejected.fillLogin('other-user', 'other-user');
  await rejected.submit('应急登录');
  await rejected.dismiss('应急用户名或密码不正确');
  assert.equal(rejected.mock.calls.length, 0);
  await rejected.fillLogin('ybh', 'ybh');
  for (const status of [403, 429]) {
    rejected.mock.access = status;
    await rejected.submit('应急登录');
    await rejected.dismiss(`HTTP ${status}`);
  }
  rejected.mock.access = 'malformed';
  await rejected.submit('应急登录');
  await rejected.dismiss('响应格式异常');
  rejected.mock.access = 'reject';
  await rejected.submit('应急登录');
  await rejected.dismiss('共享库可连接');
  await rejected.submit();
  await rejected.dismiss('用户名或密码不正确');
  await expect(rejected.emergency).toHaveCount(0);
  assert.equal(await rejected.savedLogin(), null);
  await rejected.context.close();

  for (const username of ['ww', 'wzs', 'sxr']) {
    const outage = await setup();
    outage.mock.access = 503;
    await outage.login(username, username, '应急登录');
    await outage.dismiss('已进入本机应急模式');
    await expect(outage.emergency).toBeVisible();
    await outage.page.reload();
    await expect(outage.loginButton).toHaveAccessibleName('登录');
    assert.equal(outage.mock.calls.length, 1);
    await outage.context.close();
  }

  const listOutage = await setup();
  listOutage.mock.list = 503;
  await listOutage.login('other-user');
  await listOutage.dismiss('已登录，但加载共享列表失败');
  await expect(listOutage.online).toBeVisible();
  await listOutage.context.close();

  assert.deepEqual(browserErrors, []);
  console.log('Shared login browser checks passed.');
} finally {
  await browser.close();
}
