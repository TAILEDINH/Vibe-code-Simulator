// AUTO-GENERATED & BOUNDING-BOX AUDITED FROM public/assets/office25d/sprite_meta.json
// Every entry maps to curated Kenney CC0 1.0 isometric PNG files verified on disk.

export interface DirectionalSpriteInfo {
  path: string;
  w: number;
  h: number;
  ax: number;
  ay: number;
}

export interface OfficeSpriteManifestEntry {
  dirs: Record<'0' | '90' | '180' | '270', DirectionalSpriteInfo>;
  scale: number;
  deskOffsetY: number;
  layer: string;
  supportedRotations?: Array<0 | 90 | 180 | 270>;
  supportSurfaceHeightPx?: number;
  shadowRxFactor?: number;
  shadowOffsetY?: number;
  sourcePack: string;
  license: string;
}

export interface CharacterSpriteManifestEntry {
  path: string;
  w: number;
  h: number;
  ax: number;
  ay: number;
  scale: number;
  sourcePack: string;
  license: string;
}

export const OFFICE_SPRITE_MANIFEST: Record<string, OfficeSpriteManifestEntry> = {
  "desk_simple": {
    "dirs": {
      "0": {
        "path": "furniture/desk_SE.png",
        "w": 116,
        "h": 122,
        "ax": 57.5,
        "ay": 83
      },
      "90": {
        "path": "furniture/desk_SW.png",
        "w": 117,
        "h": 121,
        "ax": 58,
        "ay": 82.5
      },
      "180": {
        "path": "furniture/desk_NE.png",
        "w": 116,
        "h": 122,
        "ax": 57,
        "ay": 82.5
      },
      "270": {
        "path": "furniture/desk_NW.png",
        "w": 117,
        "h": 122,
        "ax": 58,
        "ay": 83
      }
    },
    "scale": 0.52,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "supportSurfaceHeightPx": 22,
    "shadowRxFactor": 0.28,
    "shadowOffsetY": 0
  },
  "desk_compact": {
    "dirs": {
      "0": {
        "path": "furniture/sideTableDrawers_SE.png",
        "w": 78,
        "h": 95,
        "ax": 38.5,
        "ay": 69.5
      },
      "90": {
        "path": "furniture/sideTableDrawers_SW.png",
        "w": 78,
        "h": 95,
        "ax": 38.5,
        "ay": 69.5
      },
      "180": {
        "path": "furniture/sideTableDrawers_NE.png",
        "w": 78,
        "h": 94,
        "ax": 38.5,
        "ay": 69
      },
      "270": {
        "path": "furniture/sideTableDrawers_NW.png",
        "w": 78,
        "h": 95,
        "ax": 38.5,
        "ay": 69.5
      }
    },
    "scale": 0.52,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "supportSurfaceHeightPx": 23,
    "shadowRxFactor": 0.3
  },
  "desk_executive": {
    "dirs": {
      "0": {
        "path": "furniture/table_SW.png",
        "w": 134,
        "h": 130,
        "ax": 66.5,
        "ay": 84.5
      },
      "90": {
        "path": "furniture/table_SE.png",
        "w": 133,
        "h": 129,
        "ax": 66,
        "ay": 84.5
      },
      "180": {
        "path": "furniture/table_NW.png",
        "w": 134,
        "h": 129,
        "ax": 66.5,
        "ay": 83.5
      },
      "270": {
        "path": "furniture/table_NE.png",
        "w": 133,
        "h": 130,
        "ax": 65.5,
        "ay": 84.5
      }
    },
    "scale": 0.64,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "supportSurfaceHeightPx": 25,
    "shadowRxFactor": 0.3
  },
  "desk_corner": {
    "dirs": {
      "0": {
        "path": "furniture/deskCorner_SE.png",
        "w": 202,
        "h": 139,
        "ax": 101,
        "ay": 103
      },
      "90": {
        "path": "furniture/deskCorner_SW.png",
        "w": 141,
        "h": 182,
        "ax": 70.5,
        "ay": 151
      },
      "180": {
        "path": "furniture/deskCorner_NE.png",
        "w": 202,
        "h": 140,
        "ax": 101,
        "ay": 104
      },
      "270": {
        "path": "furniture/deskCorner_NW.png",
        "w": 141,
        "h": 182,
        "ax": 70.5,
        "ay": 151
      }
    },
    "scale": 0.66,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "supportSurfaceHeightPx": 21
  },
  "table_shared_bench": {
    "dirs": {
      "0": {
        "path": "furniture/tableCross_SW.png",
        "w": 135,
        "h": 129,
        "ax": 67.5,
        "ay": 84.5
      },
      "90": {
        "path": "furniture/tableCross_SE.png",
        "w": 134,
        "h": 128,
        "ax": 67,
        "ay": 84.5
      },
      "180": {
        "path": "furniture/tableCross_NW.png",
        "w": 135,
        "h": 128,
        "ax": 67.5,
        "ay": 84.5
      },
      "270": {
        "path": "furniture/tableCross_NE.png",
        "w": 134,
        "h": 129,
        "ax": 67,
        "ay": 84.5
      }
    },
    "scale": 0.62,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "supportSurfaceHeightPx": 24,
    "shadowRxFactor": 0.3
  },
  "table_meeting": {
    "dirs": {
      "0": {
        "path": "furniture/tableCross_SE.png",
        "w": 134,
        "h": 128,
        "ax": 67,
        "ay": 84.5
      },
      "90": {
        "path": "furniture/tableCross_SW.png",
        "w": 135,
        "h": 129,
        "ax": 67.5,
        "ay": 84.5
      },
      "180": {
        "path": "furniture/tableCross_NE.png",
        "w": 134,
        "h": 129,
        "ax": 67,
        "ay": 84.5
      },
      "270": {
        "path": "furniture/tableCross_NW.png",
        "w": 135,
        "h": 128,
        "ax": 67.5,
        "ay": 84.5
      }
    },
    "scale": 0.7,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "supportSurfaceHeightPx": 27,
    "shadowRxFactor": 0.3
  },
  "table_collab": {
    "dirs": {
      "0": {
        "path": "furniture/table_SE.png",
        "w": 133,
        "h": 129,
        "ax": 66,
        "ay": 84.5
      },
      "90": {
        "path": "furniture/table_SW.png",
        "w": 134,
        "h": 130,
        "ax": 66.5,
        "ay": 84.5
      },
      "180": {
        "path": "furniture/table_NE.png",
        "w": 133,
        "h": 130,
        "ax": 65.5,
        "ay": 84.5
      },
      "270": {
        "path": "furniture/table_NW.png",
        "w": 134,
        "h": 129,
        "ax": 66.5,
        "ay": 83.5
      }
    },
    "scale": 0.6,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "supportSurfaceHeightPx": 24,
    "shadowRxFactor": 0.3
  },
  "desk_reception": {
    "dirs": {
      "0": {
        "path": "furniture/desk_SE.png",
        "w": 116,
        "h": 122,
        "ax": 57.5,
        "ay": 83
      },
      "90": {
        "path": "furniture/desk_SW.png",
        "w": 117,
        "h": 121,
        "ax": 58,
        "ay": 82.5
      },
      "180": {
        "path": "furniture/desk_NE.png",
        "w": 116,
        "h": 122,
        "ax": 57,
        "ay": 82.5
      },
      "270": {
        "path": "furniture/desk_NW.png",
        "w": 117,
        "h": 122,
        "ax": 58,
        "ay": 83
      }
    },
    "scale": 0.58,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "supportSurfaceHeightPx": 25,
    "shadowRxFactor": 0.3
  },
  "chair_basic": {
    "dirs": {
      "0": {
        "path": "furniture/chair_SE.png",
        "w": 42,
        "h": 79,
        "ax": 21,
        "ay": 71
      },
      "90": {
        "path": "furniture/chair_SW.png",
        "w": 41,
        "h": 79,
        "ax": 20.5,
        "ay": 71
      },
      "180": {
        "path": "furniture/chair_NE.png",
        "w": 42,
        "h": 67,
        "ax": 21,
        "ay": 59
      },
      "270": {
        "path": "furniture/chair_NW.png",
        "w": 41,
        "h": 68,
        "ax": 20.5,
        "ay": 60
      }
    },
    "scale": 0.52,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "shadowRxFactor": 0.44,
    "shadowOffsetY": 1
  },
  "chair_ergonomic": {
    "dirs": {
      "0": {
        "path": "furniture/chairDesk_SE.png",
        "w": 60,
        "h": 97,
        "ax": 30,
        "ay": 88
      },
      "90": {
        "path": "furniture/chairDesk_SW.png",
        "w": 60,
        "h": 97,
        "ax": 30,
        "ay": 88
      },
      "180": {
        "path": "furniture/chairDesk_NE.png",
        "w": 60,
        "h": 78,
        "ax": 30,
        "ay": 69
      },
      "270": {
        "path": "furniture/chairDesk_NW.png",
        "w": 60,
        "h": 77,
        "ax": 30,
        "ay": 68
      }
    },
    "scale": 0.52,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "shadowRxFactor": 0.36,
    "shadowOffsetY": 1
  },
  "chair_executive": {
    "dirs": {
      "0": {
        "path": "furniture/chairModernFrameCushion_SE.png",
        "w": 42,
        "h": 75,
        "ax": 21,
        "ay": 67
      },
      "90": {
        "path": "furniture/chairModernFrameCushion_SW.png",
        "w": 41,
        "h": 75,
        "ax": 20.5,
        "ay": 67
      },
      "180": {
        "path": "furniture/chairModernFrameCushion_NE.png",
        "w": 42,
        "h": 64,
        "ax": 21,
        "ay": 56
      },
      "270": {
        "path": "furniture/chairModernFrameCushion_NW.png",
        "w": 41,
        "h": 64,
        "ax": 20.5,
        "ay": 56
      }
    },
    "scale": 0.55,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "shadowRxFactor": 0.44,
    "shadowOffsetY": 1
  },
  "chair_meeting": {
    "dirs": {
      "0": {
        "path": "furniture/chairRounded_SE.png",
        "w": 42,
        "h": 72,
        "ax": 21,
        "ay": 64
      },
      "90": {
        "path": "furniture/chairRounded_SW.png",
        "w": 41,
        "h": 73,
        "ax": 20.5,
        "ay": 65
      },
      "180": {
        "path": "furniture/chairRounded_NE.png",
        "w": 42,
        "h": 60,
        "ax": 21,
        "ay": 52
      },
      "270": {
        "path": "furniture/chairRounded_NW.png",
        "w": 41,
        "h": 61,
        "ax": 20.5,
        "ay": 53
      }
    },
    "scale": 0.52,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "shadowRxFactor": 0.44,
    "shadowOffsetY": 1
  },
  "chair_visitor": {
    "dirs": {
      "0": {
        "path": "furniture/chairCushion_SE.png",
        "w": 42,
        "h": 78,
        "ax": 21,
        "ay": 70
      },
      "90": {
        "path": "furniture/chairCushion_SW.png",
        "w": 41,
        "h": 78,
        "ax": 20.5,
        "ay": 70
      },
      "180": {
        "path": "furniture/chairCushion_NE.png",
        "w": 42,
        "h": 66,
        "ax": 21,
        "ay": 58
      },
      "270": {
        "path": "furniture/chairCushion_NW.png",
        "w": 41,
        "h": 67,
        "ax": 20.5,
        "ay": 59
      }
    },
    "scale": 0.52,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "shadowRxFactor": 0.44,
    "shadowOffsetY": 1
  },
  "chair_lounge": {
    "dirs": {
      "0": {
        "path": "furniture/loungeDesignChair_SE.png",
        "w": 116,
        "h": 114,
        "ax": 57,
        "ay": 73.5
      },
      "90": {
        "path": "furniture/loungeDesignChair_SW.png",
        "w": 116,
        "h": 113,
        "ax": 57,
        "ay": 73
      },
      "180": {
        "path": "furniture/loungeDesignChair_NE.png",
        "w": 117,
        "h": 114,
        "ax": 58,
        "ay": 73.5
      },
      "270": {
        "path": "furniture/loungeDesignChair_NW.png",
        "w": 116,
        "h": 113,
        "ax": 57.5,
        "ay": 73
      }
    },
    "scale": 0.54,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "shadowRxFactor": 0.44,
    "shadowOffsetY": 1
  },
  "pc_desktop": {
    "dirs": {
      "0": {
        "path": "furniture/computerScreen_SE.png",
        "w": 47,
        "h": 59,
        "ax": 23.5,
        "ay": 53
      },
      "90": {
        "path": "furniture/computerScreen_SW.png",
        "w": 47,
        "h": 59,
        "ax": 23.5,
        "ay": 53
      },
      "180": {
        "path": "furniture/computerScreen_NE.png",
        "w": 46,
        "h": 55,
        "ax": 23,
        "ay": 49
      },
      "270": {
        "path": "furniture/computerScreen_NW.png",
        "w": 47,
        "h": 54,
        "ax": 23.5,
        "ay": 48
      }
    },
    "scale": 0.56,
    "deskOffsetY": 20,
    "layer": "desk_top",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "monitor_single": {
    "dirs": {
      "0": {
        "path": "furniture/computerScreen_SE.png",
        "w": 47,
        "h": 59,
        "ax": 23.5,
        "ay": 53
      },
      "90": {
        "path": "furniture/computerScreen_SW.png",
        "w": 47,
        "h": 59,
        "ax": 23.5,
        "ay": 53
      },
      "180": {
        "path": "furniture/computerScreen_NE.png",
        "w": 46,
        "h": 55,
        "ax": 23,
        "ay": 49
      },
      "270": {
        "path": "furniture/computerScreen_NW.png",
        "w": 47,
        "h": 54,
        "ax": 23.5,
        "ay": 48
      }
    },
    "scale": 0.54,
    "deskOffsetY": 20,
    "layer": "desk_top",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "monitor_dual": {
    "dirs": {
      "0": {
        "path": "tech/computer-wide.png",
        "w": 49,
        "h": 43,
        "ax": 24.5,
        "ay": 37
      },
      "90": {
        "path": "tech/computer-wide.png",
        "w": 49,
        "h": 43,
        "ax": 24.5,
        "ay": 37
      },
      "180": {
        "path": "tech/computer-wide.png",
        "w": 49,
        "h": 43,
        "ax": 24.5,
        "ay": 37
      },
      "270": {
        "path": "tech/computer-wide.png",
        "w": 49,
        "h": 43,
        "ax": 24.5,
        "ay": 37
      }
    },
    "scale": 1.05,
    "deskOffsetY": 18,
    "layer": "desk_top",
    "sourcePack": "Kenney Space Station Kit (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "monitor_ultrawide": {
    "dirs": {
      "0": {
        "path": "tech/computer-wide.png",
        "w": 49,
        "h": 43,
        "ax": 24.5,
        "ay": 37
      },
      "90": {
        "path": "tech/computer-wide.png",
        "w": 49,
        "h": 43,
        "ax": 24.5,
        "ay": 37
      },
      "180": {
        "path": "tech/computer-wide.png",
        "w": 49,
        "h": 43,
        "ax": 24.5,
        "ay": 37
      },
      "270": {
        "path": "tech/computer-wide.png",
        "w": 49,
        "h": 43,
        "ax": 24.5,
        "ay": 37
      }
    },
    "scale": 1.18,
    "deskOffsetY": 18,
    "layer": "desk_top",
    "sourcePack": "Kenney Space Station Kit (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "laptop_station": {
    "dirs": {
      "0": {
        "path": "furniture/laptop_SE.png",
        "w": 50,
        "h": 52,
        "ax": 25,
        "ay": 46
      },
      "90": {
        "path": "furniture/laptop_SW.png",
        "w": 51,
        "h": 53,
        "ax": 25.5,
        "ay": 47
      },
      "180": {
        "path": "furniture/laptop_NE.png",
        "w": 50,
        "h": 34,
        "ax": 25,
        "ay": 28
      },
      "270": {
        "path": "furniture/laptop_NW.png",
        "w": 51,
        "h": 33,
        "ax": 25.5,
        "ay": 27
      }
    },
    "scale": 0.58,
    "deskOffsetY": 21,
    "layer": "desk_top",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "desk_lamp_kit": {
    "dirs": {
      "0": {
        "path": "furniture/lampRoundTable_SE.png",
        "w": 24,
        "h": 49,
        "ax": 12,
        "ay": 45
      },
      "90": {
        "path": "furniture/lampRoundTable_SW.png",
        "w": 25,
        "h": 49,
        "ax": 12.5,
        "ay": 45
      },
      "180": {
        "path": "furniture/lampRoundTable_NE.png",
        "w": 24,
        "h": 48,
        "ax": 12,
        "ay": 44
      },
      "270": {
        "path": "furniture/lampRoundTable_NW.png",
        "w": 25,
        "h": 49,
        "ax": 12.5,
        "ay": 45
      }
    },
    "scale": 0.68,
    "deskOffsetY": 21,
    "layer": "desk_top",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "desk_succulent": {
    "dirs": {
      "0": {
        "path": "furniture/plantSmall2_SE.png",
        "w": 14,
        "h": 19,
        "ax": 7,
        "ay": 16
      },
      "90": {
        "path": "furniture/plantSmall2_SW.png",
        "w": 12,
        "h": 20,
        "ax": 6,
        "ay": 17
      },
      "180": {
        "path": "furniture/plantSmall2_NE.png",
        "w": 14,
        "h": 19,
        "ax": 7,
        "ay": 16
      },
      "270": {
        "path": "furniture/plantSmall2_NW.png",
        "w": 12,
        "h": 20,
        "ax": 6,
        "ay": 17
      }
    },
    "scale": 0.62,
    "deskOffsetY": 21,
    "layer": "desk_top",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "workstation_dev_bundle": {
    "dirs": {
      "0": {
        "path": "tech/computer.png",
        "w": 25,
        "h": 38,
        "ax": 12.5,
        "ay": 32.7
      },
      "90": {
        "path": "tech/computer.png",
        "w": 25,
        "h": 38,
        "ax": 12.5,
        "ay": 32.7
      },
      "180": {
        "path": "tech/computer.png",
        "w": 25,
        "h": 38,
        "ax": 12.5,
        "ay": 32.7
      },
      "270": {
        "path": "tech/computer.png",
        "w": 25,
        "h": 38,
        "ax": 12.5,
        "ay": 32.7
      }
    },
    "scale": 1.22,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Space Station Kit (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "supportSurfaceHeightPx": 22
  },
  "workstation_creative_bundle": {
    "dirs": {
      "0": {
        "path": "tech/table-display.png",
        "w": 45,
        "h": 33,
        "ax": 22.5,
        "ay": 25.7
      },
      "90": {
        "path": "tech/table-display.png",
        "w": 45,
        "h": 33,
        "ax": 22.5,
        "ay": 25.7
      },
      "180": {
        "path": "tech/table-display.png",
        "w": 45,
        "h": 33,
        "ax": 22.5,
        "ay": 25.7
      },
      "270": {
        "path": "tech/table-display.png",
        "w": 45,
        "h": 33,
        "ax": 22.5,
        "ay": 25.7
      }
    },
    "scale": 1.25,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Space Station Kit (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "supportSurfaceHeightPx": 22
  },
  "bookshelf_oak": {
    "dirs": {
      "0": {
        "path": "furniture/bookcaseClosed_SE.png",
        "w": 67,
        "h": 137,
        "ax": 33,
        "ay": 115.5
      },
      "90": {
        "path": "furniture/bookcaseClosed_SW.png",
        "w": 67,
        "h": 137,
        "ax": 33,
        "ay": 115.5
      },
      "180": {
        "path": "furniture/bookcaseClosed_NE.png",
        "w": 68,
        "h": 137,
        "ax": 33.5,
        "ay": 114.5
      },
      "270": {
        "path": "furniture/bookcaseClosed_NW.png",
        "w": 67,
        "h": 137,
        "ax": 32.5,
        "ay": 115.5
      }
    },
    "scale": 0.5,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "supportSurfaceHeightPx": 46,
    "shadowRxFactor": 0.32,
    "shadowOffsetY": 0
  },
  "file_cabinet": {
    "dirs": {
      "0": {
        "path": "furniture/sideTable_SE.png",
        "w": 78,
        "h": 95,
        "ax": 38.5,
        "ay": 69.5
      },
      "90": {
        "path": "furniture/sideTable_SW.png",
        "w": 78,
        "h": 95,
        "ax": 38.5,
        "ay": 69.5
      },
      "180": {
        "path": "furniture/sideTable_NE.png",
        "w": 78,
        "h": 94,
        "ax": 38.5,
        "ay": 69
      },
      "270": {
        "path": "furniture/sideTable_NW.png",
        "w": 78,
        "h": 95,
        "ax": 38.5,
        "ay": 69.5
      }
    },
    "scale": 0.52,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "supportSurfaceHeightPx": 23,
    "shadowRxFactor": 0.3
  },
  "storage_credenza": {
    "dirs": {
      "0": {
        "path": "furniture/bookcaseOpenLow_SE.png",
        "w": 67,
        "h": 90,
        "ax": 33,
        "ay": 68.5
      },
      "90": {
        "path": "furniture/bookcaseOpenLow_SW.png",
        "w": 67,
        "h": 90,
        "ax": 33,
        "ay": 68.5
      },
      "180": {
        "path": "furniture/bookcaseOpenLow_NE.png",
        "w": 68,
        "h": 90,
        "ax": 33.5,
        "ay": 67.5
      },
      "270": {
        "path": "furniture/bookcaseOpenLow_NW.png",
        "w": 67,
        "h": 90,
        "ax": 32.5,
        "ay": 68.5
      }
    },
    "scale": 0.55,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "supportSurfaceHeightPx": 26,
    "shadowRxFactor": 0.32
  },
  "team_lockers": {
    "dirs": {
      "0": {
        "path": "furniture/bookcaseClosedDoors_SE.png",
        "w": 67,
        "h": 137,
        "ax": 33,
        "ay": 115.5
      },
      "90": {
        "path": "furniture/bookcaseClosedDoors_SW.png",
        "w": 67,
        "h": 137,
        "ax": 33,
        "ay": 115.5
      },
      "180": {
        "path": "furniture/bookcaseClosedDoors_NE.png",
        "w": 68,
        "h": 137,
        "ax": 33.5,
        "ay": 114.5
      },
      "270": {
        "path": "furniture/bookcaseClosedDoors_NW.png",
        "w": 67,
        "h": 137,
        "ax": 32.5,
        "ay": 115.5
      }
    },
    "scale": 0.52,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "supportSurfaceHeightPx": 48,
    "shadowRxFactor": 0.32
  },
  "equipment_cabinet": {
    "dirs": {
      "0": {
        "path": "furniture/bookcaseClosed_SE.png",
        "w": 67,
        "h": 137,
        "ax": 33,
        "ay": 115.5
      },
      "90": {
        "path": "furniture/bookcaseClosed_SW.png",
        "w": 67,
        "h": 137,
        "ax": 33,
        "ay": 115.5
      },
      "180": {
        "path": "furniture/bookcaseClosed_NE.png",
        "w": 68,
        "h": 137,
        "ax": 33.5,
        "ay": 114.5
      },
      "270": {
        "path": "furniture/bookcaseClosed_NW.png",
        "w": 67,
        "h": 137,
        "ax": 32.5,
        "ay": 115.5
      }
    },
    "scale": 0.52,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "supportSurfaceHeightPx": 48,
    "shadowRxFactor": 0.32
  },
  "whiteboard_sprint": {
    "dirs": {
      "0": {
        "path": "tech/display-wall-wide.png",
        "w": 46,
        "h": 41,
        "ax": 23,
        "ay": 35.3
      },
      "90": {
        "path": "tech/display-wall-wide.png",
        "w": 46,
        "h": 41,
        "ax": 23,
        "ay": 35.3
      },
      "180": {
        "path": "tech/display-wall-wide.png",
        "w": 46,
        "h": 41,
        "ax": 23,
        "ay": 35.3
      },
      "270": {
        "path": "tech/display-wall-wide.png",
        "w": 46,
        "h": 41,
        "ax": 23,
        "ay": 35.3
      }
    },
    "scale": 1.15,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Space Station Kit (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "planning_board": {
    "dirs": {
      "0": {
        "path": "tech/display-wall.png",
        "w": 38,
        "h": 39,
        "ax": 19,
        "ay": 33.5
      },
      "90": {
        "path": "tech/display-wall.png",
        "w": 38,
        "h": 39,
        "ax": 19,
        "ay": 33.5
      },
      "180": {
        "path": "tech/display-wall.png",
        "w": 38,
        "h": 39,
        "ax": 19,
        "ay": 33.5
      },
      "270": {
        "path": "tech/display-wall.png",
        "w": 38,
        "h": 39,
        "ax": 19,
        "ay": 33.5
      }
    },
    "scale": 1.15,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Space Station Kit (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "presentation_display": {
    "dirs": {
      "0": {
        "path": "tech/display-wall-wide.png",
        "w": 46,
        "h": 41,
        "ax": 23,
        "ay": 35.3
      },
      "90": {
        "path": "tech/display-wall-wide.png",
        "w": 46,
        "h": 41,
        "ax": 23,
        "ay": 35.3
      },
      "180": {
        "path": "tech/display-wall-wide.png",
        "w": 46,
        "h": 41,
        "ax": 23,
        "ay": 35.3
      },
      "270": {
        "path": "tech/display-wall-wide.png",
        "w": 46,
        "h": 41,
        "ax": 23,
        "ay": 35.3
      }
    },
    "scale": 1.2,
    "deskOffsetY": 0,
    "layer": "wall",
    "sourcePack": "Kenney Space Station Kit (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "sofa_studio": {
    "dirs": {
      "0": {
        "path": "furniture/loungeSofa_SE.png",
        "w": 141,
        "h": 141,
        "ax": 69.5,
        "ay": 93.5
      },
      "90": {
        "path": "furniture/loungeSofa_SW.png",
        "w": 142,
        "h": 142,
        "ax": 70.5,
        "ay": 94.5
      },
      "180": {
        "path": "furniture/loungeSofa_NE.png",
        "w": 143,
        "h": 137,
        "ax": 70.5,
        "ay": 88.5
      },
      "270": {
        "path": "furniture/loungeSofa_NW.png",
        "w": 142,
        "h": 137,
        "ax": 70,
        "ay": 89
      }
    },
    "scale": 0.6,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "shadowRxFactor": 0.3
  },
  "coffee_table": {
    "dirs": {
      "0": {
        "path": "furniture/tableCoffeeGlass_SE.png",
        "w": 110,
        "h": 102,
        "ax": 54.5,
        "ay": 65.5
      },
      "90": {
        "path": "furniture/tableCoffeeGlass_SW.png",
        "w": 110,
        "h": 102,
        "ax": 54.5,
        "ay": 65.5
      },
      "180": {
        "path": "furniture/tableCoffeeGlass_NE.png",
        "w": 110,
        "h": 103,
        "ax": 54.5,
        "ay": 66
      },
      "270": {
        "path": "furniture/tableCoffeeGlass_NW.png",
        "w": 110,
        "h": 103,
        "ax": 54,
        "ay": 66
      }
    },
    "scale": 0.56,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "supportSurfaceHeightPx": 17,
    "shadowRxFactor": 0.3
  },
  "plant_small": {
    "dirs": {
      "0": {
        "path": "furniture/plantSmall1_SE.png",
        "w": 14,
        "h": 18,
        "ax": 7,
        "ay": 15
      },
      "90": {
        "path": "furniture/plantSmall1_SW.png",
        "w": 12,
        "h": 19,
        "ax": 6,
        "ay": 16
      },
      "180": {
        "path": "furniture/plantSmall1_NE.png",
        "w": 14,
        "h": 18,
        "ax": 7,
        "ay": 15
      },
      "270": {
        "path": "furniture/plantSmall1_NW.png",
        "w": 12,
        "h": 19,
        "ax": 6,
        "ay": 16
      }
    },
    "scale": 1.18,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "shadowRxFactor": 0.44,
    "shadowOffsetY": 1
  },
  "plant_monstera": {
    "dirs": {
      "0": {
        "path": "furniture/pottedPlant_SE.png",
        "w": 28,
        "h": 85,
        "ax": 14,
        "ay": 80
      },
      "90": {
        "path": "furniture/pottedPlant_SW.png",
        "w": 28,
        "h": 84,
        "ax": 14,
        "ay": 79
      },
      "180": {
        "path": "furniture/pottedPlant_NE.png",
        "w": 28,
        "h": 85,
        "ax": 14,
        "ay": 80
      },
      "270": {
        "path": "furniture/pottedPlant_NW.png",
        "w": 28,
        "h": 84,
        "ax": 14,
        "ay": 79
      }
    },
    "scale": 0.58,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "shadowRxFactor": 0.52,
    "shadowOffsetY": 1
  },
  "tree_fiddle_leaf": {
    "dirs": {
      "0": {
        "path": "furniture/pottedPlant_SE.png",
        "w": 28,
        "h": 85,
        "ax": 14,
        "ay": 80
      },
      "90": {
        "path": "furniture/pottedPlant_SW.png",
        "w": 28,
        "h": 84,
        "ax": 14,
        "ay": 79
      },
      "180": {
        "path": "furniture/pottedPlant_NE.png",
        "w": 28,
        "h": 85,
        "ax": 14,
        "ay": 80
      },
      "270": {
        "path": "furniture/pottedPlant_NW.png",
        "w": 28,
        "h": 84,
        "ax": 14,
        "ay": 79
      }
    },
    "scale": 0.72,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "shadowRxFactor": 0.52,
    "shadowOffsetY": 1
  },
  "wall_art_frame": {
    "dirs": {
      "0": {
        "path": "furniture/lampWall_SE.png",
        "w": 31,
        "h": 28,
        "ax": 15.5,
        "ay": 24.6
      },
      "90": {
        "path": "furniture/lampWall_SW.png",
        "w": 30,
        "h": 28,
        "ax": 15,
        "ay": 24.6
      },
      "180": {
        "path": "furniture/lampWall_NE.png",
        "w": 31,
        "h": 30,
        "ax": 15.5,
        "ay": 26.4
      },
      "270": {
        "path": "furniture/lampWall_NW.png",
        "w": 31,
        "h": 30,
        "ax": 15.5,
        "ay": 26.4
      }
    },
    "scale": 0.68,
    "deskOffsetY": 0,
    "layer": "wall",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "wall_sign_plaque": {
    "dirs": {
      "0": {
        "path": "tech/display-wall.png",
        "w": 38,
        "h": 39,
        "ax": 19,
        "ay": 33.5
      },
      "90": {
        "path": "tech/display-wall.png",
        "w": 38,
        "h": 39,
        "ax": 19,
        "ay": 33.5
      },
      "180": {
        "path": "tech/display-wall.png",
        "w": 38,
        "h": 39,
        "ax": 19,
        "ay": 33.5
      },
      "270": {
        "path": "tech/display-wall.png",
        "w": 38,
        "h": 39,
        "ax": 19,
        "ay": 33.5
      }
    },
    "scale": 0.95,
    "deskOffsetY": 0,
    "layer": "wall",
    "sourcePack": "Kenney Space Station Kit (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "wall_clock": {
    "dirs": {
      "0": {
        "path": "furniture/lampWall_SE.png",
        "w": 31,
        "h": 28,
        "ax": 15.5,
        "ay": 24.6
      },
      "90": {
        "path": "furniture/lampWall_SW.png",
        "w": 30,
        "h": 28,
        "ax": 15,
        "ay": 24.6
      },
      "180": {
        "path": "furniture/lampWall_NE.png",
        "w": 31,
        "h": 30,
        "ax": 15.5,
        "ay": 26.4
      },
      "270": {
        "path": "furniture/lampWall_NW.png",
        "w": 31,
        "h": 30,
        "ax": 15.5,
        "ay": 26.4
      }
    },
    "scale": 0.62,
    "deskOffsetY": 0,
    "layer": "wall",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "rug_geometric": {
    "dirs": {
      "0": {
        "path": "furniture/rugRectangle_SE.png",
        "w": 257,
        "h": 184,
        "ax": 128.5,
        "ay": 92
      },
      "90": {
        "path": "furniture/rugRectangle_SW.png",
        "w": 258,
        "h": 184,
        "ax": 129,
        "ay": 92
      },
      "180": {
        "path": "furniture/rugRectangle_NE.png",
        "w": 258,
        "h": 185,
        "ax": 129,
        "ay": 92.5
      },
      "270": {
        "path": "furniture/rugRectangle_NW.png",
        "w": 258,
        "h": 184,
        "ax": 129,
        "ay": 92
      }
    },
    "scale": 0.48,
    "deskOffsetY": 0,
    "layer": "rug",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "espresso_bar": {
    "dirs": {
      "0": {
        "path": "furniture/kitchenCoffeeMachine_SE.png",
        "w": 35,
        "h": 43,
        "ax": 17.5,
        "ay": 37
      },
      "90": {
        "path": "furniture/kitchenCoffeeMachine_SW.png",
        "w": 35,
        "h": 43,
        "ax": 17.5,
        "ay": 37
      },
      "180": {
        "path": "furniture/kitchenCoffeeMachine_NE.png",
        "w": 35,
        "h": 38,
        "ax": 17.5,
        "ay": 32
      },
      "270": {
        "path": "furniture/kitchenCoffeeMachine_NW.png",
        "w": 35,
        "h": 38,
        "ax": 17.5,
        "ay": 32
      }
    },
    "scale": 0.72,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "light_pendant": {
    "dirs": {
      "0": {
        "path": "furniture/lampSquareFloor_SE.png",
        "w": 24,
        "h": 108,
        "ax": 12,
        "ay": 103
      },
      "90": {
        "path": "furniture/lampSquareFloor_SW.png",
        "w": 25,
        "h": 108,
        "ax": 12.5,
        "ay": 103
      },
      "180": {
        "path": "furniture/lampSquareFloor_NE.png",
        "w": 24,
        "h": 107,
        "ax": 12,
        "ay": 102
      },
      "270": {
        "path": "furniture/lampSquareFloor_NW.png",
        "w": 25,
        "h": 108,
        "ax": 12.5,
        "ay": 103
      }
    },
    "scale": 0.58,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "shadowRxFactor": 0.52,
    "shadowOffsetY": 1
  },
  "lamp_floor": {
    "dirs": {
      "0": {
        "path": "furniture/lampRoundFloor_SE.png",
        "w": 24,
        "h": 105,
        "ax": 12,
        "ay": 100
      },
      "90": {
        "path": "furniture/lampRoundFloor_SW.png",
        "w": 25,
        "h": 105,
        "ax": 12.5,
        "ay": 100
      },
      "180": {
        "path": "furniture/lampRoundFloor_NE.png",
        "w": 24,
        "h": 105,
        "ax": 12,
        "ay": 100
      },
      "270": {
        "path": "furniture/lampRoundFloor_NW.png",
        "w": 25,
        "h": 105,
        "ax": 12.5,
        "ay": 100
      }
    },
    "scale": 0.58,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "shadowRxFactor": 0.52,
    "shadowOffsetY": 1
  },
  "ac_unit": {
    "dirs": {
      "0": {
        "path": "furniture/kitchenFridgeSmall_SE.png",
        "w": 72,
        "h": 112,
        "ax": 35.5,
        "ay": 89
      },
      "90": {
        "path": "furniture/kitchenFridgeSmall_SW.png",
        "w": 72,
        "h": 113,
        "ax": 35.5,
        "ay": 89.5
      },
      "180": {
        "path": "furniture/kitchenFridgeSmall_NE.png",
        "w": 72,
        "h": 114,
        "ax": 35.5,
        "ay": 91
      },
      "270": {
        "path": "furniture/kitchenFridgeSmall_NW.png",
        "w": 72,
        "h": 114,
        "ax": 35,
        "ay": 90.5
      }
    },
    "scale": 0.54,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "water_cooler": {
    "dirs": {
      "0": {
        "path": "furniture/kitchenFridgeSmall_SE.png",
        "w": 72,
        "h": 112,
        "ax": 35.5,
        "ay": 89
      },
      "90": {
        "path": "furniture/kitchenFridgeSmall_SW.png",
        "w": 72,
        "h": 113,
        "ax": 35.5,
        "ay": 89.5
      },
      "180": {
        "path": "furniture/kitchenFridgeSmall_NE.png",
        "w": 72,
        "h": 114,
        "ax": 35.5,
        "ay": 91
      },
      "270": {
        "path": "furniture/kitchenFridgeSmall_NW.png",
        "w": 72,
        "h": 114,
        "ax": 35,
        "ay": 90.5
      }
    },
    "scale": 0.56,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "acoustic_panel": {
    "dirs": {
      "0": {
        "path": "furniture/coatRackStanding_SE.png",
        "w": 32,
        "h": 100,
        "ax": 16,
        "ay": 94
      },
      "90": {
        "path": "furniture/coatRackStanding_SW.png",
        "w": 32,
        "h": 100,
        "ax": 16,
        "ay": 94
      },
      "180": {
        "path": "furniture/coatRackStanding_NE.png",
        "w": 32,
        "h": 100,
        "ax": 16,
        "ay": 94
      },
      "270": {
        "path": "furniture/coatRackStanding_NW.png",
        "w": 32,
        "h": 100,
        "ax": 16,
        "ay": 94
      }
    },
    "scale": 0.56,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "tech_code_display": {
    "dirs": {
      "0": {
        "path": "tech/computer-system.png",
        "w": 39,
        "h": 39,
        "ax": 19.5,
        "ay": 33.5
      },
      "90": {
        "path": "tech/computer-system.png",
        "w": 39,
        "h": 39,
        "ax": 19.5,
        "ay": 33.5
      },
      "180": {
        "path": "tech/computer-system.png",
        "w": 39,
        "h": 39,
        "ax": 19.5,
        "ay": 33.5
      },
      "270": {
        "path": "tech/computer-system.png",
        "w": 39,
        "h": 39,
        "ax": 19.5,
        "ay": 33.5
      }
    },
    "scale": 1.22,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Space Station Kit (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "qa_test_bench": {
    "dirs": {
      "0": {
        "path": "tech/table-inset.png",
        "w": 50,
        "h": 38,
        "ax": 25,
        "ay": 29.6
      },
      "90": {
        "path": "tech/table-inset.png",
        "w": 50,
        "h": 38,
        "ax": 25,
        "ay": 29.6
      },
      "180": {
        "path": "tech/table-inset.png",
        "w": 50,
        "h": 38,
        "ax": 25,
        "ay": 29.6
      },
      "270": {
        "path": "tech/table-inset.png",
        "w": 50,
        "h": 38,
        "ax": 25,
        "ay": 29.6
      }
    },
    "scale": 1.28,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Space Station Kit (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "supportSurfaceHeightPx": 21
  },
  "qa_mobile_rack": {
    "dirs": {
      "0": {
        "path": "tech/computer-screen.png",
        "w": 35,
        "h": 40,
        "ax": 17.5,
        "ay": 34.4
      },
      "90": {
        "path": "tech/computer-screen.png",
        "w": 35,
        "h": 40,
        "ax": 17.5,
        "ay": 34.4
      },
      "180": {
        "path": "tech/computer-screen.png",
        "w": 35,
        "h": 40,
        "ax": 17.5,
        "ay": 34.4
      },
      "270": {
        "path": "tech/computer-screen.png",
        "w": 35,
        "h": 40,
        "ax": 17.5,
        "ay": 34.4
      }
    },
    "scale": 1.15,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Space Station Kit (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "server_rack_compute": {
    "dirs": {
      "0": {
        "path": "tech/container-tall.png",
        "w": 24,
        "h": 38,
        "ax": 12,
        "ay": 32.7
      },
      "90": {
        "path": "tech/container-tall.png",
        "w": 24,
        "h": 38,
        "ax": 12,
        "ay": 32.7
      },
      "180": {
        "path": "tech/container-tall.png",
        "w": 24,
        "h": 38,
        "ax": 12,
        "ay": 32.7
      },
      "270": {
        "path": "tech/container-tall.png",
        "w": 24,
        "h": 38,
        "ax": 12,
        "ay": 32.7
      }
    },
    "scale": 1.28,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Space Station Kit (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "network_switch_rack": {
    "dirs": {
      "0": {
        "path": "tech/container-tall.png",
        "w": 24,
        "h": 38,
        "ax": 12,
        "ay": 32.7
      },
      "90": {
        "path": "tech/container-tall.png",
        "w": 24,
        "h": 38,
        "ax": 12,
        "ay": 32.7
      },
      "180": {
        "path": "tech/container-tall.png",
        "w": 24,
        "h": 38,
        "ax": 12,
        "ay": 32.7
      },
      "270": {
        "path": "tech/container-tall.png",
        "w": 24,
        "h": 38,
        "ax": 12,
        "ay": 32.7
      }
    },
    "scale": 1.18,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Space Station Kit (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "ops_telemetry_wall": {
    "dirs": {
      "0": {
        "path": "tech/table-display-planet.png",
        "w": 36,
        "h": 31,
        "ax": 18,
        "ay": 24.2
      },
      "90": {
        "path": "tech/table-display-planet.png",
        "w": 36,
        "h": 31,
        "ax": 18,
        "ay": 24.2
      },
      "180": {
        "path": "tech/table-display-planet.png",
        "w": 36,
        "h": 31,
        "ax": 18,
        "ay": 24.2
      },
      "270": {
        "path": "tech/table-display-planet.png",
        "w": 36,
        "h": 31,
        "ax": 18,
        "ay": 24.2
      }
    },
    "scale": 1.25,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Space Station Kit (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "supportSurfaceHeightPx": 22
  },
  "design_pen_station": {
    "dirs": {
      "0": {
        "path": "tech/table-display.png",
        "w": 45,
        "h": 33,
        "ax": 22.5,
        "ay": 25.7
      },
      "90": {
        "path": "tech/table-display.png",
        "w": 45,
        "h": 33,
        "ax": 22.5,
        "ay": 25.7
      },
      "180": {
        "path": "tech/table-display.png",
        "w": 45,
        "h": 33,
        "ax": 22.5,
        "ay": 25.7
      },
      "270": {
        "path": "tech/table-display.png",
        "w": 45,
        "h": 33,
        "ax": 22.5,
        "ay": 25.7
      }
    },
    "scale": 1.25,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Space Station Kit (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "supportSurfaceHeightPx": 22
  },
  "phys_bed_single": {
    "dirs": {
      "0": {
        "path": "furniture/bedSingle_SE.png",
        "w": 175,
        "h": 162,
        "ax": 87,
        "ay": 102.5
      },
      "90": {
        "path": "furniture/bedSingle_SW.png",
        "w": 176,
        "h": 162,
        "ax": 87,
        "ay": 102
      },
      "180": {
        "path": "furniture/bedSingle_NE.png",
        "w": 176,
        "h": 146,
        "ax": 87.5,
        "ay": 86
      },
      "270": {
        "path": "furniture/bedSingle_NW.png",
        "w": 176,
        "h": 146,
        "ax": 87.5,
        "ay": 86
      }
    },
    "scale": 0.56,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "shadowRxFactor": 0.26,
    "shadowOffsetY": 2
  },
  "phys_bed_double": {
    "dirs": {
      "0": {
        "path": "furniture/bedDouble_SE.png",
        "w": 215,
        "h": 190,
        "ax": 107,
        "ay": 116.5
      },
      "90": {
        "path": "furniture/bedDouble_SW.png",
        "w": 216,
        "h": 190,
        "ax": 107.5,
        "ay": 116
      },
      "180": {
        "path": "furniture/bedDouble_NE.png",
        "w": 216,
        "h": 174,
        "ax": 107.5,
        "ay": 100
      },
      "270": {
        "path": "furniture/bedDouble_NW.png",
        "w": 216,
        "h": 174,
        "ax": 107.5,
        "ay": 100
      }
    },
    "scale": 0.58,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "shadowRxFactor": 0.26,
    "shadowOffsetY": 2
  },
  "phys_box_closed": {
    "dirs": {
      "0": {
        "path": "furniture/cardboardBoxClosed_SE.png",
        "w": 44,
        "h": 55,
        "ax": 22,
        "ay": 49
      },
      "90": {
        "path": "furniture/cardboardBoxClosed_SW.png",
        "w": 44,
        "h": 54,
        "ax": 22,
        "ay": 48
      },
      "180": {
        "path": "furniture/cardboardBoxClosed_NE.png",
        "w": 44,
        "h": 55,
        "ax": 22,
        "ay": 49
      },
      "270": {
        "path": "furniture/cardboardBoxClosed_NW.png",
        "w": 44,
        "h": 54,
        "ax": 22,
        "ay": 48
      }
    },
    "scale": 0.62,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "phys_box_open": {
    "dirs": {
      "0": {
        "path": "furniture/cardboardBoxOpen_SE.png",
        "w": 60,
        "h": 67,
        "ax": 30,
        "ay": 61
      },
      "90": {
        "path": "furniture/cardboardBoxOpen_SW.png",
        "w": 60,
        "h": 66,
        "ax": 30,
        "ay": 60
      },
      "180": {
        "path": "furniture/cardboardBoxOpen_NE.png",
        "w": 60,
        "h": 67,
        "ax": 30,
        "ay": 61
      },
      "270": {
        "path": "furniture/cardboardBoxOpen_NW.png",
        "w": 60,
        "h": 66,
        "ax": 30,
        "ay": 60
      }
    },
    "scale": 0.62,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "phys_books": {
    "dirs": {
      "0": {
        "path": "furniture/books_SE.png",
        "w": 26,
        "h": 27,
        "ax": 13,
        "ay": 23
      },
      "90": {
        "path": "furniture/books_SW.png",
        "w": 24,
        "h": 28,
        "ax": 12,
        "ay": 24
      },
      "180": {
        "path": "furniture/books_NE.png",
        "w": 26,
        "h": 27,
        "ax": 13,
        "ay": 23
      },
      "270": {
        "path": "furniture/books_NW.png",
        "w": 24,
        "h": 28,
        "ax": 12,
        "ay": 24
      }
    },
    "scale": 0.66,
    "deskOffsetY": 20,
    "layer": "desk_top",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "phys_rug_round": {
    "dirs": {
      "0": {
        "path": "furniture/rugRound_SE.png",
        "w": 134,
        "h": 97,
        "ax": 67,
        "ay": 48.5
      },
      "90": {
        "path": "furniture/rugRound_SW.png",
        "w": 135,
        "h": 98,
        "ax": 67.5,
        "ay": 49
      },
      "180": {
        "path": "furniture/rugRound_NE.png",
        "w": 136,
        "h": 97,
        "ax": 68,
        "ay": 48.5
      },
      "270": {
        "path": "furniture/rugRound_NW.png",
        "w": 135,
        "h": 98,
        "ax": 67.5,
        "ay": 49
      }
    },
    "scale": 0.64,
    "deskOffsetY": 0,
    "layer": "rug",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "phys_doorway": {
    "dirs": {
      "0": {
        "path": "furniture/doorway_SE.png",
        "w": 59,
        "h": 148,
        "ax": 29.5,
        "ay": 130.2
      },
      "90": {
        "path": "furniture/doorway_SW.png",
        "w": 60,
        "h": 148,
        "ax": 30,
        "ay": 135
      },
      "180": {
        "path": "furniture/doorway_NE.png",
        "w": 59,
        "h": 148,
        "ax": 29.5,
        "ay": 130.2
      },
      "270": {
        "path": "furniture/doorway_NW.png",
        "w": 60,
        "h": 147,
        "ax": 30,
        "ay": 134
      }
    },
    "scale": 0.48,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "phys_doorway_open": {
    "dirs": {
      "0": {
        "path": "furniture/doorwayOpen_SE.png",
        "w": 59,
        "h": 148,
        "ax": 29.5,
        "ay": 130.2
      },
      "90": {
        "path": "furniture/doorwayOpen_SW.png",
        "w": 60,
        "h": 148,
        "ax": 30,
        "ay": 135
      },
      "180": {
        "path": "furniture/doorwayOpen_NE.png",
        "w": 59,
        "h": 148,
        "ax": 29.5,
        "ay": 130.2
      },
      "270": {
        "path": "furniture/doorwayOpen_NW.png",
        "w": 60,
        "h": 147,
        "ax": 30,
        "ay": 134
      }
    },
    "scale": 0.48,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "keyboard_setup": {
    "dirs": {
      "0": {
        "path": "furniture/computerKeyboard_SE.png",
        "w": 41,
        "h": 33,
        "ax": 20.5,
        "ay": 29
      },
      "90": {
        "path": "furniture/computerKeyboard_SW.png",
        "w": 42,
        "h": 33,
        "ax": 21,
        "ay": 29
      },
      "180": {
        "path": "furniture/computerKeyboard_NE.png",
        "w": 41,
        "h": 31,
        "ax": 20.5,
        "ay": 27
      },
      "270": {
        "path": "furniture/computerKeyboard_NW.png",
        "w": 41,
        "h": 31,
        "ax": 20.5,
        "ay": 27
      }
    },
    "scale": 0.36,
    "deskOffsetY": 19,
    "layer": "desk_top",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "mouse_setup": {
    "dirs": {
      "0": {
        "path": "furniture/computerMouse_SE.png",
        "w": 11,
        "h": 11,
        "ax": 5.5,
        "ay": 9
      },
      "90": {
        "path": "furniture/computerMouse_SW.png",
        "w": 11,
        "h": 11,
        "ax": 5.5,
        "ay": 9
      },
      "180": {
        "path": "furniture/computerMouse_NE.png",
        "w": 11,
        "h": 10,
        "ax": 5.5,
        "ay": 8
      },
      "270": {
        "path": "furniture/computerMouse_NW.png",
        "w": 11,
        "h": 10,
        "ax": 5.5,
        "ay": 8
      }
    },
    "scale": 0.44,
    "deskOffsetY": 19,
    "layer": "desk_top",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  },
  "phys_wardrobe": {
    "dirs": {
      "0": {
        "path": "furniture/bookcaseClosedDoors_SE.png",
        "w": 67,
        "h": 137,
        "ax": 33,
        "ay": 115.5
      },
      "90": {
        "path": "furniture/bookcaseClosedDoors_SW.png",
        "w": 67,
        "h": 137,
        "ax": 33,
        "ay": 115.5
      },
      "180": {
        "path": "furniture/bookcaseClosedDoors_NE.png",
        "w": 68,
        "h": 137,
        "ax": 33.5,
        "ay": 114.5
      },
      "270": {
        "path": "furniture/bookcaseClosedDoors_NW.png",
        "w": 67,
        "h": 137,
        "ax": 32.5,
        "ay": 115.5
      }
    },
    "scale": 0.52,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "shadowRxFactor": 0.32
  },
  "phys_nightstand": {
    "dirs": {
      "0": {
        "path": "furniture/sideTableDrawers_SE.png",
        "w": 78,
        "h": 95,
        "ax": 38.5,
        "ay": 69.5
      },
      "90": {
        "path": "furniture/sideTableDrawers_SW.png",
        "w": 78,
        "h": 95,
        "ax": 38.5,
        "ay": 69.5
      },
      "180": {
        "path": "furniture/sideTableDrawers_NE.png",
        "w": 78,
        "h": 94,
        "ax": 38.5,
        "ay": 69
      },
      "270": {
        "path": "furniture/sideTableDrawers_NW.png",
        "w": 78,
        "h": 95,
        "ax": 38.5,
        "ay": 69.5
      }
    },
    "scale": 0.48,
    "deskOffsetY": 0,
    "layer": "floor",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ],
    "supportSurfaceHeightPx": 21,
    "shadowRxFactor": 0.3
  },
  "desk_books": {
    "dirs": {
      "0": {
        "path": "furniture/books_SE.png",
        "w": 26,
        "h": 27,
        "ax": 13,
        "ay": 23
      },
      "90": {
        "path": "furniture/books_SW.png",
        "w": 24,
        "h": 28,
        "ax": 12,
        "ay": 24
      },
      "180": {
        "path": "furniture/books_NE.png",
        "w": 26,
        "h": 27,
        "ax": 13,
        "ay": 23
      },
      "270": {
        "path": "furniture/books_NW.png",
        "w": 24,
        "h": 28,
        "ax": 12,
        "ay": 24
      }
    },
    "scale": 0.54,
    "deskOffsetY": 21,
    "layer": "desk_top",
    "sourcePack": "Kenney Furniture Kit v2.0 (CC0)",
    "license": "CC0 1.0",
    "supportedRotations": [
      0,
      90,
      180,
      270
    ]
  }
};

export const CHARACTER_SPRITE_MANIFEST: Record<string, CharacterSpriteManifestEntry> = {
  "planner": {
    "path": "characters/robot_planner.png",
    "w": 32,
    "h": 41,
    "ax": 16.0,
    "ay": 37.7,
    "scale": 1.0,
    "sourcePack": "Kenney Mini Characters 1 (CC0)",
    "license": "CC0 1.0"
  },
  "researcher": {
    "path": "characters/robot_researcher.png",
    "w": 32,
    "h": 41,
    "ax": 16.0,
    "ay": 37.7,
    "scale": 1.0,
    "sourcePack": "Kenney Mini Characters 1 (CC0)",
    "license": "CC0 1.0"
  },
  "designer": {
    "path": "characters/robot_designer.png",
    "w": 32,
    "h": 41,
    "ax": 16.0,
    "ay": 37.7,
    "scale": 1.0,
    "sourcePack": "Kenney Mini Characters 1 (CC0)",
    "license": "CC0 1.0"
  },
  "coder": {
    "path": "characters/robot_coder.png",
    "w": 32,
    "h": 41,
    "ax": 16.0,
    "ay": 37.7,
    "scale": 1.0,
    "sourcePack": "Kenney Mini Characters 1 (CC0)",
    "license": "CC0 1.0"
  },
  "qa": {
    "path": "characters/robot_qa.png",
    "w": 32,
    "h": 41,
    "ax": 16.0,
    "ay": 37.7,
    "scale": 1.0,
    "sourcePack": "Kenney Mini Characters 1 (CC0)",
    "license": "CC0 1.0"
  },
  "marketing": {
    "path": "characters/robot_marketing.png",
    "w": 32,
    "h": 41,
    "ax": 16.0,
    "ay": 37.7,
    "scale": 1.0,
    "sourcePack": "Kenney Mini Characters 1 (CC0)",
    "license": "CC0 1.0"
  },
  "operations": {
    "path": "characters/robot_operations.png",
    "w": 32,
    "h": 41,
    "ax": 16.0,
    "ay": 37.7,
    "scale": 1.0,
    "sourcePack": "Kenney Mini Characters 1 (CC0)",
    "license": "CC0 1.0"
  },
  "manager": {
    "path": "characters/robot_manager.png",
    "w": 32,
    "h": 41,
    "ax": 16.0,
    "ay": 37.7,
    "scale": 1.0,
    "sourcePack": "Kenney Mini Characters 1 (CC0)",
    "license": "CC0 1.0"
  },
  "founder_casual": {
    "path": "characters/founder_casual.png",
    "w": 40,
    "h": 46,
    "ax": 20.0,
    "ay": 42.3,
    "scale": 1.04,
    "sourcePack": "Kenney Mini Characters 1 (CC0)",
    "license": "CC0 1.0"
  },
  "founder_suit": {
    "path": "characters/founder_suit.png",
    "w": 38,
    "h": 42,
    "ax": 19.0,
    "ay": 38.6,
    "scale": 1.04,
    "sourcePack": "Kenney Mini Characters 1 (CC0)",
    "license": "CC0 1.0"
  }
};

export function getDirectionalSpriteInfo(
  itemId: string,
  rotationDeg: number
): { entry: OfficeSpriteManifestEntry; dir: DirectionalSpriteInfo } | null {
  const entry = OFFICE_SPRITE_MANIFEST[itemId];
  if (!entry) return null;
  const norm = (((rotationDeg % 360) + 360) % 360);
  const key = (norm === 90 ? '90' : norm === 180 ? '180' : norm === 270 ? '270' : '0') as '0' | '90' | '180' | '270';
  return { entry, dir: entry.dirs[key] };
}

export function getSupportSurfaceHeightPx(itemId?: string | null): number {
  if (!itemId) return 20;
  const entry = OFFICE_SPRITE_MANIFEST[itemId];
  return entry?.supportSurfaceHeightPx ?? 20;
}

export interface NormalizedSpriteMetadata {
  assetId: string;
  pivotX: number;
  pivotY: number;
  groundAnchorX: number;
  groundAnchorY: number;
  footprintWidth: number;
  footprintHeight: number;
  elevation: number;
  depthSortingReference: 'footprint_front' | 'surface_top' | 'floor_rug' | 'wall_plane';
  shadowAnchor: { offsetX: number; offsetY: number; rxFactor: number };
  collisionGeometry: { solid: boolean; layer: string };
  supportSurfaceMetadata: { isSupportSurface: boolean; heightPx: number };
}

export function getNormalizedSpriteMetadata(
  itemId: string,
  rotationDeg = 0,
  footprintW = 1,
  footprintH = 1
): NormalizedSpriteMetadata | null {
  const info = getDirectionalSpriteInfo(itemId, rotationDeg);
  if (!info) return null;
  const { entry, dir } = info;
  const depthRef =
    entry.layer === 'rug'
      ? 'floor_rug'
      : entry.layer === 'desk_top'
      ? 'surface_top'
      : entry.layer === 'wall'
      ? 'wall_plane'
      : 'footprint_front';
  return {
    assetId: itemId,
    pivotX: dir.w > 0 ? dir.ax / dir.w : 0.5,
    pivotY: dir.h > 0 ? dir.ay / dir.h : 0.9,
    groundAnchorX: dir.ax,
    groundAnchorY: dir.ay,
    footprintWidth: footprintW,
    footprintHeight: footprintH,
    elevation: entry.layer === 'desk_top' ? Math.abs(entry.deskOffsetY || 20) : 0,
    depthSortingReference: depthRef,
    shadowAnchor: {
      offsetX: 3,
      offsetY: entry.shadowOffsetY ?? 1,
      rxFactor: entry.shadowRxFactor ?? 0.65,
    },
    collisionGeometry: {
      solid: entry.layer === 'floor',
      layer: entry.layer,
    },
    supportSurfaceMetadata: {
      isSupportSurface: typeof entry.supportSurfaceHeightPx === 'number' && entry.supportSurfaceHeightPx > 0,
      heightPx: entry.supportSurfaceHeightPx ?? 0,
    },
  };
}

/**
 * Resolves a real isometric sprite thumbnail URL and dimensions
 * for Build Studio catalog cards and inspectors directly from OFFICE_SPRITE_MANIFEST.
 * Uses a relative `./assets/...` path so it works in both Vite web builds and packaged Electron (`file://`) builds.
 */
export function getSpriteThumbnailMeta(
  itemId: string,
  rotationDeg: 0 | 90 | 180 | 270 = 0
): { url: string; relativePath: string; width: number; height: number } | null {
  const entry = OFFICE_SPRITE_MANIFEST[itemId];
  if (!entry) return null;
  const dirKey = String(((rotationDeg % 360) + 360) % 360) as '0' | '90' | '180' | '270';
  const dirInfo =
    entry.dirs[dirKey] ??
    entry.dirs['0'] ??
    entry.dirs['90'] ??
    entry.dirs['180'] ??
    entry.dirs['270'];
  if (!dirInfo?.path) return null;
  return {
    url: `./assets/office25d/sprites/${dirInfo.path}`,
    relativePath: dirInfo.path,
    width: dirInfo.w,
    height: dirInfo.h,
  };
}

export function getSpriteThumbnailUrl(
  itemId: string,
  rotationDeg: 0 | 90 | 180 | 270 = 0
): string | null {
  return getSpriteThumbnailMeta(itemId, rotationDeg)?.url ?? null;
}


