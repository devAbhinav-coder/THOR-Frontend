"use client";

import * as React from "react";

// Dynamic lookup avoids Next.js 15 / webpack static export errors on React.Activity
// while still using Activity at runtime when running on React 19.2+.
const activityKey = "Activity";
const ActivityComponent = React[activityKey];

export const HasActivity = typeof ActivityComponent !== "undefined";

export function ActivityWrapper({ mode, children }) {
  if (HasActivity) {
    return React.createElement(ActivityComponent, { mode }, children);
  }
  return React.createElement(React.Fragment, null, children);
}
