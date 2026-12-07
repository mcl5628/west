/* ============ EDIT HERE ============ */
export const CONFIG = {
  whatsapp: "256705552402",   // WhatsApp number, country code first, no + or spaces
  location: ""                // e.g. "Fort Portal, Uganda". Leave empty to hide.
};
export const CATS = { stone:"Stone cladding", tile:"Tile fixing", plan:"House planning", elec:"Electrical & camera installation", plumb:"Plumbing" };
/* Add real photos: put images in the public/images folder and set img: "/images/name.jpg".
   size: "big" (large), "md" (medium), "sm" (small). */
export const PROJECTS = [
  { title:"Stone-clad feature wall",        cat:"stone", img:"", size:"big" },
  { title:"Bathroom floor and wall tiles",  cat:"tile",  img:"", size:"sm"  },
  { title:"Family home floor plan",         cat:"plan",  img:"", size:"sm"  },
  { title:"Entrance pillars in stone",      cat:"stone", img:"", size:"md"  },
  { title:"CCTV and security lighting",     cat:"elec",  img:"", size:"md"  },
  { title:"Kitchen and bathroom plumbing",  cat:"plumb", img:"", size:"md"  }
];
/* ================================== */

/* Before and after sliders. Put the two photos in public/images and set the paths,
   for example before: "/images/wall-before.jpg", after: "/images/wall-after.jpg".
   Take both photos from the same spot and angle so the slider lines up.
   Leave them empty to show a drawing until the photos are ready.
   cat is one of: stone, tile, plan, elec, plumb. */
export const BEFORE_AFTER = [
  { title:"Stone cladding makeover",   cat:"stone", before:"", after:"" },
  { title:"Bathroom tiling",           cat:"tile",  before:"", after:"" },
  { title:"From plan to finished home", cat:"plan", before:"", after:"" }
];