import type { APIRoute, GetStaticPaths } from "astro";
import { pressFiles, readPressFile } from "../../lib/press";

export const getStaticPaths = (() =>
  pressFiles.map((file) => ({ params: { file: file.name }, props: { source: file.source } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) =>
  new Response(readPressFile(props.source as string), { headers: { "Content-Type": "image/png" } });
