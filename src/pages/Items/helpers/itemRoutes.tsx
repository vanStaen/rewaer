import React from "react";
import { Navigate, useParams } from "react-router-dom";

/** Path of the item list page */
export const ITEMS_PATH = "/items";

/** Path of the detail page of an item */
export const getItemPath = (id: number | string): string =>
  `/item/${encodeURIComponent(String(id))}`;

/** Old /items/:id links now live at /item/:id */
export const LegacyItemRedirect: React.FC = () => {
  const { id } = useParams();
  return <Navigate to={id ? getItemPath(id) : ITEMS_PATH} replace />;
};
