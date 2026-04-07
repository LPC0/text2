
// main.js — 初始化 Cesium 并加载子目录 date/MySchool 中的 text1.glb
// 注意：为了本地测试你已提供 token（短期测试可放在此处，生产请用后端注入）
Cesium.Ion.defaultAccessToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiI0ODJlN2U2Mi05YzAzLTQ0YmQtYTJlNC05ZWI0ZjZmYTM3ODUiLCJpZCI6MzczMzQ2LCJpYXQiOjE3NjY5Nzk1NDB9.9046gchfT7XtrNrYkufmoG6g7DAdCfuGNdOPz3Owy5Q';

const viewer = new Cesium.Viewer('cesiumContainer', {
  baseLayerPicker: false,
  infoBox: false,
  selectionIndicator: false,
  shouldAnimate: true,
  timeline: false,
  animation: false,
});

viewer.cesiumWidget.creditContainer.style.display = 'none';

// 全局按键调试（用于确认浏览器是否向页面分发键盘事件）
document.addEventListener('keydown', function (e) {
  try {
    console.log('[GLOBAL keydown]', e.type, e.code || e.key, 'active=', document.activeElement && document.activeElement.tagName);
  } catch (e) {}
}, false);

// 相机与模型位置信息（示例坐标：可替换为真实经纬度）
const longitude = 116.788242;
const latitude = 36.538248;
const height = 133.3099999997426;
const position = Cesium.Cartesian3.fromDegrees(longitude, latitude, height);

// 支持两种加载方式：
// 1) 通过 Cesium ion 托管的 asset（需上传到 ion 并替换 assetId）
// 2) 本地 glb 文件（请把 存放到 date/MySchool/ 下，示例文件名：校园数据1.glb）
// 注意：路径中含中文或空格时使用 encodeURI 确保浏览器请求正确
const localModelUrl = encodeURI('date/MySchool/校园数据1.glb');

// 如果你已在 ion 上传模型，请把 assetId 设置为数字，例如: const assetId = 12345;
// 否则保持为 null，代码将回退到本地 glb 加载。
const assetId = null;

// 运行时模型切换支持：跟踪当前加载的实体或 tileset
let currentModelEntity = null;
let currentTileset = null;
let currentBlobUrl = null; // 若通过 blob 加载需在替换时 revoke

function clearCurrentModel() {
  try {
    if (currentTileset) {
      viewer.scene.primitives.remove(currentTileset);
      currentTileset = null;
    }
    if (currentModelEntity) {
      viewer.entities.remove(currentModelEntity);
      currentModelEntity = null;
    }
    if (currentBlobUrl) {
      URL.revokeObjectURL(currentBlobUrl);
      currentBlobUrl = null;
    }
  } catch (e) {
    console.warn('clearCurrentModel error', e);
  }
}

function loadTilesetUrl(tilesetUrl) {
  clearCurrentModel();
  const loadStart = (typeof performance !== 'undefined') ? performance.now() : Date.now();
  currentTileset = new Cesium.Cesium3DTileset({ url: tilesetUrl });
  viewer.scene.primitives.add(currentTileset);
  currentTileset.readyPromise.then(() => {
    viewer.zoomTo(currentTileset);
    const loadTime = ((typeof performance !== 'undefined') ? performance.now() : Date.now()) - loadStart;
    try { updateLoadTime(loadTime); } catch (e) {}
    console.log('Tileset 加载完成:', tilesetUrl, 'loadTime=', loadTime);
  }).otherwise((err) => {
    console.error('Tileset 加载失败', err);
    alert('3D Tiles 加载失败，请检查 URL 与 CORS 设置');
  });
}
window.loadTilesetUrl = loadTilesetUrl;

function loadIonAsset(id) {
  clearCurrentModel();
  try {
    const loadStart = (typeof performance !== 'undefined') ? performance.now() : Date.now();
    const resource = Cesium.IonResource.fromAssetId(id);
    currentTileset = new Cesium.Cesium3DTileset({ url: resource });
    viewer.scene.primitives.add(currentTileset);
    currentTileset.readyPromise.then(() => {
      viewer.zoomTo(currentTileset);
      const loadTime = ((typeof performance !== 'undefined') ? performance.now() : Date.now()) - loadStart;
      try { updateLoadTime(loadTime); } catch (e) {}
      console.log('从 Cesium ion 加载 asset 完成，assetId=', id, 'loadTime=', loadTime);
    }).otherwise((err) => {
      console.error('从 ion 加载 asset 失败', err);
      alert('从 Cesium ion 加载模型失败，请检查 assetId 与 token');
    });
  } catch (e) {
    console.error('loadIonAsset error', e);
  }
}
window.loadIonAsset = loadIonAsset;

function loadGlbUrl(url) {
  clearCurrentModel();
  const loadStart = (typeof performance !== 'undefined') ? performance.now() : Date.now();
  currentModelEntity = viewer.entities.add({
    name: '校园模型',
    position: position,
    // 使模型顺时针旋转 90°（绕垂直轴），如需反向请改为 -90 或调整为变量
    orientation: Cesium.Transforms.headingPitchRollQuaternion(position, new Cesium.HeadingPitchRoll(Cesium.Math.toRadians(90), 0, 0)),
    model: {
      uri: url,
      minimumPixelSize: 64,
      maximumScale: 20000,
    }
  });

  // 某些 Cesium 发行版或环境中 entity.model.readyPromise 可能不存在。
  // 为避免脚本因未捕获的 TypeError 中断，先做存在性检查并提供降级处理。
  try {
    const model = currentModelEntity && currentModelEntity.model;
    const readyPromise = model && (model.readyPromise || model.ready);
    if (readyPromise && typeof readyPromise.then === 'function') {
      // 支持 when.js 风格的 otherwise 或 Promise.prototype.catch
      const onLoaded = function () {
        try {
          if (viewer && typeof viewer.flyTo === 'function') {
            viewer.flyTo(currentModelEntity).then(() => console.log('模型加载并定位完成'));
          } else {
            console.log('模型已加载，但 viewer.flyTo 无法调用');
          }
        } catch (e) { console.warn('flyTo failed', e); }
        try { const loadTime = ((typeof performance !== 'undefined') ? performance.now() : Date.now()) - loadStart; updateLoadTime(loadTime); } catch (e) {}
      };
      const onFailed = function (err) {
        console.error('模型加载失败', err);
        try { alert('模型加载失败，请检查控制台与模型路径'); } catch (e) {}
      };
      if (typeof readyPromise.otherwise === 'function') {
        readyPromise.then(onLoaded).otherwise(onFailed);
      } else if (typeof readyPromise.catch === 'function') {
        readyPromise.then(onLoaded).catch(onFailed);
      } else {
        // 最小处理：直接 then
        readyPromise.then(onLoaded);
      }
    } else {
      // 降级：没有 readyPromise，直接尝试飞行到实体（模型可能仍在加载）
      try {
        viewer.flyTo(currentModelEntity).then(() => console.log('模型定位（无 readyPromise）完成'));
      } catch (e) {
        console.warn('无法使用 flyTo 定位模型（无 readyPromise）', e);
      }
    }
  } catch (e) {
    console.error('loadGlbUrl 内部错误', e);
  }

  if (url && url.startsWith('blob:')) {
    currentBlobUrl = url;
  }
}
window.loadGlbUrl = loadGlbUrl;

function loadModelFromUrl(url) {
  if (!url) return;
  const clean = url.split('?')[0].toLowerCase();
  if (clean.endsWith('.json') || clean.includes('tileset')) {
    loadTilesetUrl(url);
  } else {
    // 默认按 glb/gltf 处理
    loadGlbUrl(url);
  }
}
window.loadModelFromUrl = loadModelFromUrl;

// 页面初始加载逻辑：优先 ion assetId，其次本地 localModelUrl
if (assetId) {
  loadIonAsset(assetId);
} else if (localModelUrl) {
  loadGlbUrl(localModelUrl);
}

// 自由漫游功能已从代码与界面中移除。
// 如果将来需要复原，请在此处重新实现相应的按键/指针锁逻辑。

// 简单点击查询示例：点击模型显示名称
viewer.screenSpaceEventHandler.setInputAction(function onLeftClick(movement) {
  const picked = viewer.scene.pick(movement.position);
  if (Cesium.defined(picked) && picked.id) {
    alert('选中: ' + (picked.id.name || '模型'));
  }
}, Cesium.ScreenSpaceEventType.LEFT_CLICK);

// 视角快捷函数
function flyToTopView() {
  viewer.camera.flyTo({
    destination: Cesium.Cartesian3.fromDegrees(longitude, latitude, 500),
    orientation: {
      heading: Cesium.Math.toRadians(0.0),
      pitch: Cesium.Math.toRadians(-90.0),
      roll: 0.0,
    }
  });
}

// 底图切换函数（全局可调用）
function setBaseMap(type) {
  // 移除现有底图
  viewer.imageryLayers.removeAll();
  let provider = null;
  if (type === 'OpenStreetMap') {
    provider = new Cesium.UrlTemplateImageryProvider({
      url: 'https://a.tile.openstreetmap.org/{z}/{x}/{y}.png',
      credit: '© OpenStreetMap contributors'
    });
  } else if (type === 'Esri') {
    provider = new Cesium.UrlTemplateImageryProvider({
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      credit: 'Esri'
    });
  } else if (type === 'StamenToner') {
    provider = new Cesium.UrlTemplateImageryProvider({
      url: 'https://stamen-tiles.a.ssl.fastly.net/toner/{z}/{x}/{y}.png',
      credit: 'Stamen'
    });
  } else if (type === 'None') {
    // 不添加任何底图
    return;
  }

  if (provider) {
    viewer.imageryLayers.addImageryProvider(provider);
  }
}

// 页面初始化时默认加载地图贴图
setBaseMap('OpenStreetMap');

// ---------------- 性能、位置与测量工具支持 ----------------
// 更新加载时间显示（ms）
function updateLoadTime(ms) {
  try {
    const el = document.getElementById('loadTime');
    if (el) el.textContent = (ms && !isNaN(ms)) ? Math.round(ms) + ' ms' : '-';
  } catch (e) {}
}

// FPS 统计（简单实现）
function updateFPS(now) {
  try {
    const el = document.getElementById('fps');
    if (!el) return;
    el.textContent = (now && !isNaN(now)) ? now.toFixed(1) : '-';
  } catch (e) {}
}

// 启动 FPS 计数器
(function startFPSMonitor() {
  let last = (typeof performance !== 'undefined') ? performance.now() : Date.now();
  let frames = 0;
  function tick(now) {
    frames++;
    now = now || ((typeof performance !== 'undefined') ? performance.now() : Date.now());
    if (now - last >= 1000) {
      const fps = (frames * 1000) / (now - last);
      updateFPS(fps);
      frames = 0;
      last = now;
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();

// 鼠标位置（经纬度、海拔）实时显示
try {
  const moveHandler = new Cesium.ScreenSpaceEventHandler(viewer.canvas);
  moveHandler.setInputAction(function (movement) {
    try {
      let cartesian = null;
      if (viewer.scene.pickPositionSupported) {
        cartesian = viewer.scene.pickPosition(movement.endPosition);
      }
      if (!cartesian) {
        cartesian = viewer.camera.pickEllipsoid(movement.endPosition, viewer.scene.globe.ellipsoid);
      }
      if (cartesian) {
        const carto = Cesium.Cartographic.fromCartesian(cartesian);
        const lon = Cesium.Math.toDegrees(carto.longitude);
        const lat = Cesium.Math.toDegrees(carto.latitude);
        const h = (typeof carto.height === 'number') ? carto.height : 0;
        const lonEl = document.getElementById('lon');
        const latEl = document.getElementById('lat');
        const altEl = document.getElementById('alt');
        if (lonEl) lonEl.textContent = lon.toFixed(6);
        if (latEl) latEl.textContent = lat.toFixed(6);
        if (altEl) altEl.textContent = h.toFixed(2) + ' m';
      } else {
        const lonEl = document.getElementById('lon');
        const latEl = document.getElementById('lat');
        const altEl = document.getElementById('alt');
        if (lonEl) lonEl.textContent = '-';
        if (latEl) latEl.textContent = '-';
        if (altEl) altEl.textContent = '-';
      }
    } catch (e) {}
  }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);
} catch (e) { console.warn('鼠标位置监听初始化失败', e); }

// 测量工具（测距/测面/剖面）
let _measureHandler = null;
let _measureEntities = [];
let _measurePoints = [];

function _clearMeasureEntities() {
  try {
    _measureEntities.forEach(ent => { try { viewer.entities.remove(ent); } catch (e) {} });
    _measureEntities = [];
  } catch (e) {}
}

function clearMeasurements() {
  try {
    if (_measureHandler) { _measureHandler.destroy(); _measureHandler = null; }
    _measurePoints = [];
    _clearMeasureEntities();
    const res = document.getElementById('measureResult'); if (res) res.innerHTML = '';
  } catch (e) { console.warn(e); }
}
window.clearMeasurements = clearMeasurements;

function _pickPosition(screenPos) {
  try {
    let cart = null;
    if (viewer.scene.pickPositionSupported) cart = viewer.scene.pickPosition(screenPos);
    if (!cart) cart = viewer.camera.pickEllipsoid(screenPos, viewer.scene.globe.ellipsoid);
    return cart;
  } catch (e) { return null; }
}

function _geodesicDistance(a, b) {
  try {
    const c1 = Cesium.Cartographic.fromCartesian(a);
    const c2 = Cesium.Cartographic.fromCartesian(b);
    const geo = new Cesium.EllipsoidGeodesic(c1, c2);
    if (typeof geo.surfaceDistance === 'number') return geo.surfaceDistance;
  } catch (e) {}
  return Cesium.Cartesian3.distance(a, b);
}

function _polygonArea(positions) {
  if (!positions || positions.length < 3) return 0;
  const origin = positions[0];
  const transform = Cesium.Transforms.eastNorthUpToFixedFrame(origin);
  const inv = Cesium.Matrix4.inverse(transform, new Cesium.Matrix4());
  const pts = positions.map(p => {
    const local = Cesium.Matrix4.multiplyByPoint(inv, p, new Cesium.Cartesian3());
    return { x: local.x, y: local.y };
  });
  let area2 = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    area2 += pts[i].x * pts[j].y - pts[j].x * pts[i].y;
  }
  return Math.abs(area2) * 0.5;
}

function _renderMeasurementPreview(mode, previewPos) {
  _clearMeasureEntities();
  const pts = _measurePoints.slice();
  if (previewPos) pts.push(previewPos);
  if (pts.length === 0) return;

  // 点实体
  pts.forEach((p, idx) => {
    const pointEntity = viewer.entities.add({
      position: p,
      point: { pixelSize: 8, color: Cesium.Color.YELLOW }
    });
    _measureEntities.push(pointEntity);
  });

  if (mode === 'distance' || mode === 'profile') {
    const poly = viewer.entities.add({
      polyline: {
        positions: pts,
        width: 3,
        material: Cesium.Color.ORANGE
      }
    });
    _measureEntities.push(poly);
  } else if (mode === 'area' && pts.length >= 3) {
    const poly = viewer.entities.add({
      polygon: {
        hierarchy: pts,
        material: Cesium.Color.fromAlpha(Cesium.Color.CYAN, 0.25),
        outline: true,
        outlineColor: Cesium.Color.CYAN
      }
    });
    _measureEntities.push(poly);
  }

  // 计算并展示结果
  const resEl = document.getElementById('measureResult');
  if (!resEl) return;
  if (mode === 'distance') {
    let total = 0;
    for (let i = 1; i < pts.length; i++) total += _geodesicDistance(pts[i - 1], pts[i]);
    resEl.innerHTML = '<div>总距离：<strong>' + (total >= 1000 ? (total/1000).toFixed(3) + ' km' : total.toFixed(2) + ' m') + '</strong></div>';
  } else if (mode === 'area') {
    const area = _polygonArea(pts);
    resEl.innerHTML = '<div>面积：<strong>' + (area >= 1000000 ? (area/1000000).toFixed(3) + ' km²' : area.toFixed(2) + ' m²') + '</strong></div>';
  } else if (mode === 'profile') {
    // 简单剖面：列出每个点的海拔
    let html = '<div>剖面点数：' + pts.length + '</div><div style="max-height:120px; overflow:auto;">';
    pts.forEach((p, i) => {
      const c = Cesium.Cartographic.fromCartesian(p);
      const h = (typeof c.height === 'number') ? c.height.toFixed(2) : '-';
      const lon = Cesium.Math.toDegrees(c.longitude).toFixed(6);
      const lat = Cesium.Math.toDegrees(c.latitude).toFixed(6);
      html += '<div>点' + (i+1) + ': ' + lon + ', ' + lat + ', 高程: ' + h + ' m</div>';
    });
    html += '</div>';
    resEl.innerHTML = html;
  }
}

function startMeasure(mode) {
  clearMeasurements();
  if (!mode) return;
  _measureHandler = new Cesium.ScreenSpaceEventHandler(viewer.canvas);

  // 点击添加点
  _measureHandler.setInputAction(function (click) {
    const pos = _pickPosition(click.position);
    if (!pos) return;
    _measurePoints.push(pos);
    _renderMeasurementPreview(mode);
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

  // 鼠标移动时预览
  _measureHandler.setInputAction(function (movement) {
    try {
      const pos = _pickPosition(movement.endPosition);
      _renderMeasurementPreview(mode, pos);
    } catch (e) {}
  }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);

  // 右键结束（结束后保留结果，需手动清除）
  _measureHandler.setInputAction(function () {
    if (_measureHandler) { _measureHandler.destroy(); _measureHandler = null; }
  }, Cesium.ScreenSpaceEventType.RIGHT_CLICK);
}

window.startDistanceMeasure = function () { startMeasure('distance'); };
window.startAreaMeasure = function () { startMeasure('area'); };
window.startProfileMeasure = function () { startMeasure('profile'); };

// 页面加载时尝试将加载时间置为未知
try { updateLoadTime(null); } catch (e) {}

// ---------------- 屏蔽内置 OSGB 上传入口（按用户请求） ----------------
// 仅对 OSGB 上传控件做隐藏与友好提示，避免误删包含该关键词的容器（从而影响弹窗等功能）。
(function disableOsgbConversionUI() {
  try {
    window.addEventListener('DOMContentLoaded', function () {
      try {
        // 优雅隐藏特定的 OSGB 元素（只针对已知 id）
        const osgbInput = document.getElementById('osgbFileInput');
        const uploadBtn = document.getElementById('uploadOsgbBtn');
        const osgbStatus = document.getElementById('osgbStatus');

        if (osgbInput) {
          osgbInput.style.display = 'none';
          // 如果前面有 label 描述 OSGB，尽量也隐藏它
          const prev = osgbInput.previousElementSibling;
          if (prev && prev.tagName && prev.tagName.toLowerCase() === 'label' && (prev.innerText || '').toLowerCase().includes('osgb')) {
            prev.style.display = 'none';
          }
        }
        if (uploadBtn) uploadBtn.style.display = 'none';
        if (osgbStatus) osgbStatus.style.display = 'none';

        // 在工具区插入替代说明，提醒使用者先外部转换
        const toolsSection = document.getElementById('toolsSection') || document.getElementById('modelControls');
        if (toolsSection) {
          const noteId = 'osgb-removed-note';
          if (!document.getElementById(noteId)) {
            const note = document.createElement('div');
            note.id = noteId;
            note.style.marginTop = '6px';
            note.style.color = '#ffd';
            note.style.fontSize = '13px';
            note.textContent = '注意：内置 OSGB 转换已移除。请先将 .osgb 转为 .glb 或 .gltf（使用 Assimp/Blender 等），再使用“加载本地文件”或 URL 加载。';
            const modelControls = document.getElementById('modelControls');
            if (modelControls) modelControls.appendChild(note);
            else toolsSection.appendChild(note);
          }
        }

        // 保持对 /upload_osgb 的网络请求拦截，以防旧页面脚本误调用
        if (window.fetch) {
          const originalFetch = window.fetch;
          window.fetch = function (input, init) {
            try {
              const url = (typeof input === 'string') ? input : (input && input.url) || '';
              if (typeof url === 'string' && url.indexOf('/upload_osgb') !== -1) {
                console.warn('Blocked request to /upload_osgb (conversion disabled).');
                return Promise.reject(new Error('OSGB conversion disabled'));
              }
            } catch (e) {}
            return originalFetch.apply(this, arguments);
          };
        }

        // 同样拦截 XMLHttpRequest 对 /upload_osgb 的调用
        (function () {
          const XHR = window.XMLHttpRequest;
          if (!XHR) return;
          const origOpen = XHR.prototype.open;
          const origSend = XHR.prototype.send;
          XHR.prototype.open = function (method, url) {
            this.__requestUrl = url;
            return origOpen.apply(this, arguments);
          };
          XHR.prototype.send = function (body) {
            try {
              if (typeof this.__requestUrl === 'string' && this.__requestUrl.indexOf('/upload_osgb') !== -1) {
                console.warn('Blocked XHR to /upload_osgb (conversion disabled).');
                if (this.onreadystatechange) { this.readyState = 4; this.status = 0; }
                return;
              }
            } catch (e) {}
            return origSend.apply(this, arguments);
          };
        })();

      } catch (e) { console.warn('disableOsgbConversionUI error', e); }
    });
  } catch (e) { console.warn('Global disableOsgbConversionUI fail', e); }
})();



