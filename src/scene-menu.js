/** 四场景共用的轻量场景菜单：点外部或按 Esc 收起。 */
export function initSceneMenu() {
  const menus = [...document.querySelectorAll('.scene-menu')];
  if (!menus.length) return;
  for (const menu of menus) {
    menu.addEventListener('toggle', () => {
      if (!menu.open) return;
      for (const other of menus) if (other !== menu) other.open = false;
    });
  }
  document.addEventListener('pointerdown', (event) => {
    for (const menu of menus) {
      if (menu.open && !menu.contains(event.target)) menu.open = false;
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.code === 'Escape') for (const menu of menus) menu.open = false;
  });
}
