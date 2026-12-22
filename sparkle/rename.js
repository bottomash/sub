function renameNode(name) {
  if (typeof name !== "string") {
    return name;
  }

  return name
    .replace(/美国[\s\-－—_]*/g, "")
    .replace(/(\d)x/g, "$1X")
    .replace(/(\S+)(\d{2}) (\|) (\w{2})/g, " $1 $2")
    .replace(/(丨)(\d{1,2}X) (\w{2})/g, " $2")
    .replace(/(ˣ¹)/g, " 1X")
    .replace(/(ˣ²)/g, " 2X")
    .replace(/(ˣ³)/g, " 3X")
    .replace(/(ˣ⁴)/g, " 4X")
    .replace(/(ˣ⁵)/g, " 5X")
    .replace(/(\p{Script=Han}{2,5})(丨)/gu, " $1$2")
    .replace(/\s+/g, " ")
    .trim();
}

function applyNodeOverride(config) {
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    config = {};
  }

  delete config["global-client-fingerprint"];

  let proxies = Array.isArray(config.proxies) ? config.proxies : [];
  const renamed = new Map();

  for (const proxy of proxies) {
    if (
      proxy &&
      typeof proxy === "object" &&
      !Array.isArray(proxy) &&
      typeof proxy.name === "string"
    ) {
      const from = proxy.name;
      const to = renameNode(from);
      proxy.name = to;
      if (from !== to && !renamed.has(from)) {
        renamed.set(from, to);
      }
    }
  }

  config.proxies = proxies;

  // 节点改名后同步更新引用旧节点名的位置，避免策略组/规则指向不存在的节点
  const groups = Array.isArray(config["proxy-groups"])
    ? config["proxy-groups"]
    : [];
  const groupNames = new Set();

  for (const group of groups) {
    if (
      group &&
      typeof group === "object" &&
      !Array.isArray(group) &&
      typeof group.name === "string"
    ) {
      groupNames.add(group.name);
    }
  }

  const renameRef = (name) => {
    if (typeof name !== "string" || groupNames.has(name)) {
      return name;
    }
    return renamed.has(name) ? renamed.get(name) : name;
  };

  for (const group of groups) {
    if (
      group &&
      typeof group === "object" &&
      !Array.isArray(group) &&
      Array.isArray(group.proxies)
    ) {
      group.proxies = group.proxies.map(renameRef);
    }
  }

  const rules = Array.isArray(config.rules) ? config.rules : [];

  for (let index = 0; index < rules.length; index++) {
    const rule = rules[index];
    if (typeof rule !== "string") {
      continue;
    }
    const parts = rule.split(",");
    const targetIndex = parts[0] === "MATCH" ? 1 : 2;
    if (targetIndex >= parts.length) {
      continue;
    }
    const target = parts[targetIndex].trim();
    const renamedTarget = renameRef(target);
    if (renamedTarget !== target) {
      parts[targetIndex] = parts[targetIndex].replace(target, () => renamedTarget);
      rules[index] = parts.join(",");
    }
  }

  return config;
}

function main(config) {
  return applyNodeOverride(config);
}
