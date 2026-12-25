// 此文件由 script/build-configs.mjs 根据 sparkle/rename.js 和 sparkle/policy.yml 自动生成，请勿手动修改。

function renameNode(name) {
  if (typeof name !== "string") {
    return name;
  }

  return name
    .replace(/(\d)x/g, "$1X")
    .replace(/(\S+)(\d{2}) (\|) (\w{2})/g, " $1 $2")
    .replace(/(丨)(\d{1,2}X) (\w{2})/g, " $2")
    .replace(/(ˣ¹)/g, " 1X")
    .replace(/(ˣ²)/g, " 2X")
    .replace(/(ˣ³)/g, " 3X")
    .replace(/(ˣ⁴)/g, " 4X")
    .replace(/(ˣ⁵)/g, " 5X")
    .replace(/([🇦-🇿]{2})(\S)/gu, "$1 $2")
    .replace(/[|丨｜]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function applyNodeOverride(config) {
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    config = {};
  }

  delete config["global-client-fingerprint"];

  let proxies = Array.isArray(config.proxies) ? config.proxies : [];

  for (const proxy of proxies) {
    if (
      proxy &&
      typeof proxy === "object" &&
      !Array.isArray(proxy) &&
      typeof proxy.name === "string"
    ) {
      proxy.name = renameNode(proxy.name);
    }
  }

  config.proxies = proxies;

  return config;
}

const policyOverride = {
  "mode": "rule",
  "ipv6": false,
  "allow-lan": true,
  "mixed-port": 7890,
  "keep-alive-interval": 15,
  "find-process-mode": "always",
  "dns": {
    "enable": true,
    "listen": "0.0.0.0:1053",
    "enhanced-mode": "fake-ip",
    "fake-ip-range": "198.18.0.1/16",
    "fake-ip-filter": [
      "*.lan",
      "msftncsi.com",
      "131.107.255.255/32",
      "msftconnecttest.com",
      "localhost.ptlogin2.qq.com"
    ],
    "nameserver": [
      "223.5.5.5",
      "119.29.29.29"
    ]
  },
  "proxy-groups": [
    {
      "name": "AGI",
      "type": "fallback",
      "interval": 300,
      "url": "https://www.gstatic.com/generate_204",
      "include-all": true,
      "filter": "(美国|新加坡).*1[xX]",
      "exclude-filter": "家宽|游戏",
      "icon": "https://raw.zhai.dev/Koolson/Qure/master/IconSet/Color/AI.png"
    },
    {
      "name": "SSH",
      "type": "fallback",
      "interval": 300,
      "url": "https://www.gstatic.com/generate_204",
      "include-all": true,
      "filter": "(日本|香港|新加坡|韩国).*[12][xX]",
      "exclude-filter": "家宽|游戏",
      "icon": "https://raw.zhai.dev/Koolson/Qure/master/IconSet/Color/America_Map.png"
    },
    {
      "name": "Auto",
      "type": "fallback",
      "interval": 300,
      "url": "https://www.gstatic.com/generate_204",
      "proxies": [
        "PROXY"
      ],
      "include-all": true,
      "filter": "(日本|香港|新加坡|韩国).*[12][xX]",
      "exclude-filter": "家宽|游戏",
      "icon": "https://raw.zhai.dev/Koolson/Qure/master/IconSet/Color/Auto.png"
    },
    {
      "name": "PROXY",
      "type": "select",
      "include-all": true,
      "filter": "(日本|香港|新加坡|韩国).*[12][xX]",
      "exclude-filter": "家宽|游戏",
      "icon": "https://raw.zhai.dev/Koolson/Qure/master/IconSet/Color/Proxy.png"
    },
    {
      "name": "OneDrive",
      "type": "select",
      "proxies": [
        "DIRECT",
        "Auto"
      ],
      "icon": "https://raw.zhai.dev/Koolson/Qure/master/IconSet/Color/OneDrive.png"
    },
    {
      "name": "GLOBAL",
      "type": "select",
      "proxies": [
        "DIRECT",
        "Auto"
      ],
      "icon": "https://raw.zhai.dev/Koolson/Qure/master/IconSet/Color/Global.png"
    }
  ],
  "rule-providers": {
    "agi": {
      "type": "http",
      "format": "text",
      "behavior": "classical",
      "interval": 86400,
      "url": "https://raw.zhai.dev/bottomash/sub/latest/rule/agi.txt"
    },
    "ssh": {
      "type": "http",
      "format": "text",
      "behavior": "classical",
      "interval": 86400,
      "url": "https://raw.zhai.dev/bottomash/sub/latest/rule/ssh.txt"
    },
    "apple": {
      "type": "http",
      "format": "text",
      "behavior": "classical",
      "interval": 86400,
      "url": "https://raw.zhai.dev/bottomash/sub/latest/rule/apple.txt"
    },
    "proxy": {
      "type": "http",
      "format": "text",
      "behavior": "classical",
      "interval": 86400,
      "url": "https://raw.zhai.dev/bottomash/sub/latest/rule/proxy.txt"
    },
    "direct": {
      "type": "http",
      "format": "text",
      "behavior": "classical",
      "interval": 86400,
      "url": "https://raw.zhai.dev/bottomash/sub/latest/rule/direct.txt"
    },
    "onedrive": {
      "type": "http",
      "format": "text",
      "behavior": "classical",
      "interval": 86400,
      "url": "https://raw.zhai.dev/bottomash/sub/latest/rule/onedrive.txt"
    }
  },
  "rules": [
    "DOMAIN-SUFFIX,onedrive.live.com,Auto",
    "DOMAIN-SUFFIX,ad.12306.cn,REJECT",
    "RULE-SET,agi,AGI",
    "RULE-SET,ssh,SSH",
    "RULE-SET,onedrive,OneDrive",
    "RULE-SET,direct,DIRECT",
    "RULE-SET,proxy,Auto",
    "GEOIP,LAN,DIRECT",
    "GEOIP,CN,DIRECT",
    "MATCH,Auto"
  ]
};

const replaceKeys = new Set(["proxy-groups", "rule-providers", "rules"]);

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function cloneValue(value) {
  if (Array.isArray(value)) {
    return value.map(cloneValue);
  }
  if (isPlainObject(value)) {
    const result = {};
    for (const [key, item] of Object.entries(value)) {
      result[key] = cloneValue(item);
    }
    return result;
  }
  return value;
}

function deepMerge(target, source) {
  const result = { ...target };
  for (const [key, value] of Object.entries(source)) {
    if (isPlainObject(value) && isPlainObject(result[key])) {
      result[key] = deepMerge(result[key], value);
    } else {
      result[key] = cloneValue(value);
    }
  }
  return result;
}

function applyPolicyOverride(config) {
  const result = isPlainObject(config) ? { ...config } : {};
  for (const [key, value] of Object.entries(policyOverride)) {
    if (replaceKeys.has(key)) {
      result[key] = cloneValue(value);
    } else if (isPlainObject(value) && isPlainObject(result[key])) {
      result[key] = deepMerge(result[key], value);
    } else {
      result[key] = cloneValue(value);
    }
  }
  return result;
}

function main(config) {
  return applyPolicyOverride(applyNodeOverride(config));
}
