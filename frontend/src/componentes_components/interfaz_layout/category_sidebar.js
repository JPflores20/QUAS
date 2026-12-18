/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * category_sidebar.js
 * En esta parte desarrollé la barra lateral de categorías con nombres completos
 * y oficiales de marca para Fermentaciones, Reposos e Integrado (BBT).
 */

const OFFICIAL_SHEET_LABELS = {
  'COR': 'Corona',
  'CORONA': 'Corona',
  'CORONA NACIONAL': 'Corona Nacional',
  'COE': 'Corona Europa',
  'CORONA E': 'Corona Europa',
  'CORONA EUROPA': 'Corona Europa',
  'CLSH': 'Corona Light Shine',
  'CLS': 'Corona Light Shine',
  'CORONA LIGHT SHINE': 'Corona Light Shine',
  'CORONA LIGHT': 'Corona Light',
  'COR GOLDEN LIGHT': 'Corona Golden Light',
  'CORONA GOLDEN LIGHT': 'Corona Golden Light',
  'GOLDEN': 'Corona Golden Light',
  'MOD': 'Modelo Especial',
  'MODELO': 'Modelo Especial',
  'MODELO ESPECIAL': 'Modelo Especial',
  'MPM': 'Modelo Pura Malta',
  'MODELO PM': 'Modelo Pura Malta',
  'MODELO PURA MALTA': 'Modelo Pura Malta',
  'NEGRA': 'Negra Modelo',
  'NEGRA MODELO': 'Negra Modelo',
  'CHOCO': 'Chocolate Negra',
  'CHOCOLATE': 'Chocolate Negra',
  'CHOCOLATE NEGRA': 'Chocolate Negra',
  'VIC': 'Victoria',
  'VICTORIA': 'Victoria',
  'M.ULTRA': 'Michelob Ultra',
  'MICHELOB': 'Michelob Ultra',
  'MU': 'Michelob Ultra',
  'MICHELOB ULTRA': 'Michelob Ultra',
  'BL': 'Bud Light',
  'BUD LIGHT': 'Bud Light',
  'BW': 'Budweiser',
  'BUDWEISER': 'Budweiser',
  'BARR': 'Barrilito',
  'BARRIL': 'Barrilito',
  'BARRILITO': 'Barrilito',
  'PAC': 'Pacífico',
  'PACIFICO': 'Pacífico',
  'PACÍFICO': 'Pacífico',
  'PAC_LIG': 'Pacífico Light',
  'PAC LIGHT': 'Pacífico Light',
  'PACIFICO LIGHT': 'Pacífico Light',
  'PAC_SUAVE': 'Pacífico Suave',
  'PAC SUAVE': 'Pacífico Suave',
  'PACIFICO SUAVE': 'Pacífico Suave',
  'EST J': 'Estrella Jalisco',
  'ESTRELLA JAL.': 'Estrella Jalisco',
  'ESTRELLA': 'Estrella Jalisco',
  'ESTRELLA JALISCO': 'Estrella Jalisco',
  'FLY': 'Flying Fish',
  'FLYING FISH': 'Flying Fish',
  'LIMON': 'Limón & Sal',
  'LIMÓN': 'Limón & Sal',
  'SAL LIMON': 'Limón & Sal',
  'LIMON & SAL': 'Limón & Sal',
  'LIMÓN & SAL': 'Limón & Sal',
  'TAJIN': 'Tajín',
  'TAJÍN': 'Tajín',
  'VICKY CHAMOY': 'Vicky Chamoy',
  'BASE MANGO': 'Base Mango',
  'MANGO CHAMOY': 'Mango Chamoy',
  'BASE PIÑA': 'Base Piña',
  'BASE PINA': 'Base Piña',
  'AL LLENAR': 'Al Llenar',
  'MONITOREOS': 'Monitoreos',
  'FILTROS': 'Filtros',
  'RESTOS': 'Restos',
  'LISTAS': 'Listas',
  'RESULTADOS': 'Resultados',
  'CMF': 'CMF',
  'BD': 'BD'
};

/** Traduce siglas de pestañas Excel a su nombre completo oficial para las 3 etapas. */
export function format_sheet_display_name(cat_id, fallback_label = '') {
  if (!cat_id || cat_id === 'TODAS') return fallback_label || 'Todas las Categorías';
  const clave_norm = String(cat_id).trim().toUpperCase().replace(/\s+/g, ' ');
  return OFFICIAL_SHEET_LABELS[clave_norm] || fallback_label || cat_id;
}

/**
 * Renderiza la barra lateral secundaria de categorías
 * @param {HTMLElement} container_element
 * @param {Object} options
 */
export function render_category_sidebar(container_element, {
  title = 'Categorías',
  categories = [],
  active_category = 'TODAS',
  on_select = () => {}
}) {
  if (!container_element) return;

  const actual_sheets_count = categories.filter(c => c.id !== 'TODAS').length || categories.length;
  const is_collapsed = container_element.classList.contains('collapsed');

  container_element.innerHTML = `
    <aside class="category_sidebar">
      <div class="category_sidebar_header">
        <div class="category_sidebar_title_box">
          <span class="category_sidebar_icon">📑</span>
          <h3 class="category_sidebar_title">${title}</h3>
        </div>
        <div style="display: flex; align-items: center; gap: 0.35rem;">
          <span class="category_total_badge">${actual_sheets_count}</span>
          <button type="button" class="category_sidebar_toggle" id="btn_toggle_cat_sidebar" title="${is_collapsed ? 'Expandir pestañas' : 'Colapsar pestañas'}">${is_collapsed ? '▶' : '◀'}</button>
        </div>
      </div>

      <div class="category_search_wrap">
        <input type="text" id="category_search_input" class="category_search_input" placeholder="Filtrar categoría..." />
      </div>

      <nav class="category_nav">
        <ul class="category_list" id="category_list_items">
          ${categories.length === 0 ? `
            <li style="padding: 1.5rem 1rem; text-align: center; color: var(--text-secondary, #94a3b8); font-size: 0.85rem; line-height: 1.5;">
              <span style="display: block; font-size: 1.5rem; margin-bottom: 0.5rem;">📂</span>
              Sin hojas cargadas.<br>Carga tu archivo Excel para ver las pestañas.
            </li>
          ` : categories.map(cat => {
            const is_active = cat.id === active_category;
            const display_label = format_sheet_display_name(cat.id, cat.label);
            const search_terms = `${display_label} ${cat.id || ''} ${cat.label || ''}`.toLowerCase();
            return `
              <li class="category_item ${is_active ? 'active' : ''}" data-cat-id="${cat.id}" data-search-terms="${search_terms.replace(/"/g, '&quot;')}">
                <button type="button" class="category_btn" title="${display_label}">
                  <span class="category_label_box">
                    <span class="category_bullet ${is_active ? 'active' : ''}"></span>
                    <span class="category_name">${display_label}</span>
                  </span>
                  ${cat.count !== undefined ? `<span class="category_count_badge">${cat.count}</span>` : ''}
                </button>
              </li>
            `;
          }).join('')}
        </ul>
      </nav>
    </aside>
  `;

  const list_container = container_element.querySelector('#category_list_items');
  if (list_container) {
    list_container.addEventListener('click', (e) => {
      const item = e.target.closest('.category_item');
      if (!item) return;
      const cat_id = item.getAttribute('data-cat-id');
      list_container.querySelectorAll('.category_item').forEach(el => el.classList.remove('active'));
      item.classList.add('active');
      on_select(cat_id);
    });
  }

  const search_input = container_element.querySelector('#category_search_input');
  if (search_input && list_container) {
    search_input.addEventListener('input', (e) => {
      const query = e.target.value.toLowerCase().trim();
      list_container.querySelectorAll('.category_item').forEach(item => {
        const text = item.getAttribute('data-search-terms') || item.textContent.toLowerCase();
        item.style.display = text.includes(query) ? 'block' : 'none';
      });
    });
  }

  const toggle_btn = container_element.querySelector('#btn_toggle_cat_sidebar');
  if (toggle_btn) {
    toggle_btn.addEventListener('click', () => {
      container_element.classList.toggle('collapsed');
      const collapsed_now = container_element.classList.contains('collapsed');
      toggle_btn.textContent = collapsed_now ? '▶' : '◀';
      toggle_btn.title = collapsed_now ? 'Expandir pestañas' : 'Colapsar pestañas';
    });
  }
}
