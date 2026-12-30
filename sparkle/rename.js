const RENAME_RULES = [
  // 1. 统一倍率（小写 x 与上标 ˣ¹~ˣ⁵）
  { pattern: "(\\d)x", target: "$1X" },
  { pattern: "ˣ¹", target: " 1X" },
  { pattern: "ˣ²", target: " 2X" },
  { pattern: "ˣ³", target: " 3X" },
  { pattern: "ˣ⁴", target: " 4X" },
  { pattern: "ˣ⁵", target: " 5X" },

  // 2. D 节点：香港01 | HK (3X) -> 香港 01 (3X)
  { pattern: "(\\S+)(\\d{2}) [|丨｜] [A-Z]{2}\\b", target: "$1 $2" },

  // 3. 顶部节点：| 1X US -> 1X（兼容 | / 丨 / ｜）
  { pattern: "[|丨｜]\\s*(\\d{1,2}X) [A-Z]{2}\\b", target: " $1" },

  // 4. U 节点：| KR 1X / | MY 3X -> 1X / 3X（保留 DRT/MIX/BGP/IEPL）
  { pattern: "[|丨｜]\\s*[A-Z]{2} (\\d{1,2}X)", target: " $1" },

  // 5. 国旗与文字间加空格、清理竖线与多余空白
  { pattern: "([🇦-🇿]{2})(\\S)", target: "$1 $2" },
  { pattern: "[|丨｜]", target: " " },
  { pattern: "\\s+", target: " " },
  { pattern: "^\\s+|\\s+$", target: "" },
];

// JS 端规则：必须带 gu flag 以支持国旗 Emoji 范围 [🇦-🇿]
const JS_RENAME_RULES = RENAME_RULES.map(({ pattern, target }) => ({
  regex: new RegExp(pattern, "gu"),
  target,
}));

// Mihomo proxy-providers 规则：将 $1X 转为 Go RE2 语法 ${1}X
const PROVIDER_RENAME_RULES = RENAME_RULES.map(({ pattern, target }) => ({
  pattern,
  target: target.replace(/\$(\d+)(?=[A-Za-z0-9_])/g, "${$1}"),
}));

function renameNode(name) {
  return JS_RENAME_RULES.reduce(
    (acc, { regex, target }) => acc.replace(regex, target),
    name
  );
}

function applyNodeOverride(config) {
  delete config["global-client-fingerprint"];

  // 1. 处理顶层 proxies
  if (Array.isArray(config.proxies)) {
    config.proxies.forEach((proxy) => {
      if (proxy && typeof proxy.name === "string") {
        proxy.name = renameNode(proxy.name);
      }
    });
  }

  // 2. 注入到所有 proxy-providers 的 override.proxy-name
  const providers = config["proxy-providers"];
  if (providers && typeof providers === "object") {
    Object.values(providers).forEach((provider) => {
      if (!provider || typeof provider !== "object") return;
      provider.override = provider.override || {};
      const existing = Array.isArray(provider.override["proxy-name"])
        ? provider.override["proxy-name"]
        : [];
      provider.override["proxy-name"] = [...existing, ...PROVIDER_RENAME_RULES];
    });
  }

  return config;
}

function main(config) {
  return applyNodeOverride(config);
}
