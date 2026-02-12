from __future__ import annotations

import json
import uuid
from typing import Any

from schemas.export import ExportFormat, ExportRequest, ExportResult
from schemas.level import LevelSpec
from schemas.zone import ZoneInSpec, ZoneTypeEnum
from schemas.poi import POIInSpec
from schemas.route import RouteInSpec
from schemas.biome import BiomeInSpec


class ExportService:
    """Exports a LevelSpec into engine-specific formats."""

    def export(self, request: ExportRequest) -> ExportResult:
        if request.format == ExportFormat.UNREAL_JSON:
            return self._export_unreal(request)
        elif request.format == ExportFormat.UNITY_JSON:
            return self._export_unity(request)
        elif request.format == ExportFormat.GLB:
            return self._export_glb(request)
        else:
            return ExportResult(
                format=request.format,
                filename="error.json",
                content_type="application/json",
                data=None,
                message=f"Unsupported export format: {request.format}",
                warnings=[],
            )

    def _export_unreal(self, request: ExportRequest) -> ExportResult:
        spec = request.level_spec
        warnings: list[str] = []
        scale_factor = request.options.get("scale_factor", 100.0) if request.options else 100.0

        actors: list[dict[str, Any]] = []

        for zone in spec.zones:
            actor = {
                "ObjectClass": "ForgeFlowZoneActor",
                "ObjectName": f"Zone_{zone.id}",
                "Properties": {
                    "ZoneType": zone.type.value.upper(),
                    "Label": zone.label,
                    "RelativeLocation": {
                        "X": zone.position_x * scale_factor,
                        "Y": zone.position_y * scale_factor,
                        "Z": 0.0,
                    },
                    "BoxExtent": {
                        "X": (zone.width / 2) * scale_factor,
                        "Y": (zone.height / 2) * scale_factor,
                        "Z": 200.0,
                    },
                    "Rotation": {
                        "Pitch": 0.0,
                        "Yaw": zone.rotation,
                        "Roll": 0.0,
                    },
                    "BiomeId": zone.biome_id or "",
                    "Metadata": zone.metadata or {},
                },
            }
            actors.append(actor)

        for poi in spec.pois:
            actor = {
                "ObjectClass": "ForgeFlowPOIActor",
                "ObjectName": f"POI_{poi.id}",
                "Properties": {
                    "POIType": poi.type.value.upper(),
                    "Label": poi.label,
                    "RelativeLocation": {
                        "X": poi.position_x * scale_factor,
                        "Y": poi.position_y * scale_factor,
                        "Z": 0.0,
                    },
                    "ZoneId": poi.zone_id or "",
                    "CustomProperties": poi.properties or {},
                },
            }
            actors.append(actor)

        spline_actors: list[dict[str, Any]] = []
        for route in spec.routes:
            spline_points = []
            for point in route.points:
                spline_points.append({
                    "Position": {
                        "X": point.x * scale_factor,
                        "Y": point.y * scale_factor,
                        "Z": 0.0,
                    },
                    "ArriveTangent": {"X": 0.0, "Y": 0.0, "Z": 0.0},
                    "LeaveTangent": {"X": 0.0, "Y": 0.0, "Z": 0.0},
                })

            spline_actor = {
                "ObjectClass": "ForgeFlowRouteSpline",
                "ObjectName": f"Route_{route.id}",
                "Properties": {
                    "Label": route.label,
                    "SourceZoneId": route.source_zone_id or "",
                    "TargetZoneId": route.target_zone_id or "",
                    "SplineColor": _hex_to_unreal_color(route.color),
                    "bAnimated": route.animated,
                    "SplinePoints": spline_points,
                },
            }
            spline_actors.append(spline_actor)

        biome_data: list[dict[str, Any]] = []
        for biome in spec.biomes:
            biome_data.append({
                "ObjectClass": "ForgeFlowBiomeConfig",
                "ObjectName": f"Biome_{biome.id}",
                "Properties": {
                    "BiomeType": biome.type.value.upper(),
                    "GroundMaterial": f"/Game/Materials/{biome.ground_material}",
                    "FoliageDensity": biome.foliage_density,
                    "LightingProfile": biome.lighting_profile,
                    "AmbientSound": biome.ambient_sound or "",
                    "GameplayModifiers": biome.gameplay_modifiers or {},
                },
            })

        level_data = {
            "FormatVersion": "1.0",
            "Engine": "UnrealEngine",
            "LevelName": request.level_name,
            "GridSettings": {
                "Columns": spec.grid_columns,
                "Rows": spec.grid_rows,
                "CellSize": scale_factor,
            },
            "Actors": actors,
            "SplineActors": spline_actors,
            "BiomeConfigs": biome_data,
        }

        if not spec.zones:
            warnings.append("Level has no zones defined.")
        if not spec.routes:
            warnings.append("Level has no routes defined; navigation may not work.")

        return ExportResult(
            format=ExportFormat.UNREAL_JSON,
            filename=f"{request.level_name}_Unreal.json",
            content_type="application/json",
            data=level_data,
            message=f"Successfully exported level '{request.level_name}' for Unreal Engine.",
            warnings=warnings,
        )

    def _export_unity(self, request: ExportRequest) -> ExportResult:
        spec = request.level_spec
        warnings: list[str] = []
        scale_factor = request.options.get("scale_factor", 1.0) if request.options else 1.0

        game_objects: list[dict[str, Any]] = []

        for zone in spec.zones:
            go = {
                "name": f"Zone_{zone.label.replace(' ', '_')}",
                "tag": "ForgeFlowZone",
                "layer": "Zones",
                "transform": {
                    "position": {
                        "x": zone.position_x * scale_factor,
                        "y": 0.0,
                        "z": zone.position_y * scale_factor,
                    },
                    "rotation": {"x": 0.0, "y": zone.rotation, "z": 0.0},
                    "scale": {
                        "x": zone.width * scale_factor,
                        "y": 1.0,
                        "z": zone.height * scale_factor,
                    },
                },
                "components": [
                    {
                        "type": "BoxCollider",
                        "isTrigger": True,
                        "size": {"x": 1.0, "y": 2.0, "z": 1.0},
                    },
                    {
                        "type": "ForgeFlowZone",
                        "zoneType": zone.type.value,
                        "label": zone.label,
                        "biomeId": zone.biome_id or "",
                        "metadata": zone.metadata or {},
                    },
                ],
            }
            game_objects.append(go)

        for poi in spec.pois:
            go = {
                "name": f"POI_{poi.label.replace(' ', '_')}",
                "tag": "ForgeFlowPOI",
                "layer": "POIs",
                "transform": {
                    "position": {
                        "x": poi.position_x * scale_factor,
                        "y": 0.0,
                        "z": poi.position_y * scale_factor,
                    },
                    "rotation": {"x": 0.0, "y": 0.0, "z": 0.0},
                    "scale": {"x": 1.0, "y": 1.0, "z": 1.0},
                },
                "components": [
                    {
                        "type": "SphereCollider",
                        "isTrigger": True,
                        "radius": 0.5,
                    },
                    {
                        "type": "ForgeFlowPOI",
                        "poiType": poi.type.value,
                        "label": poi.label,
                        "zoneId": poi.zone_id or "",
                        "properties": poi.properties or {},
                    },
                ],
            }
            game_objects.append(go)

        path_objects: list[dict[str, Any]] = []
        for route in spec.routes:
            waypoints = []
            for point in route.points:
                waypoints.append({
                    "x": point.x * scale_factor,
                    "y": 0.0,
                    "z": point.y * scale_factor,
                })

            path_obj = {
                "name": f"Route_{route.label.replace(' ', '_')}",
                "tag": "ForgeFlowRoute",
                "layer": "Routes",
                "components": [
                    {
                        "type": "LineRenderer",
                        "startColor": route.color,
                        "endColor": route.color,
                        "startWidth": 0.1,
                        "endWidth": 0.1,
                        "positionCount": len(waypoints),
                    },
                    {
                        "type": "ForgeFlowRoute",
                        "label": route.label,
                        "sourceZoneId": route.source_zone_id or "",
                        "targetZoneId": route.target_zone_id or "",
                        "animated": route.animated,
                        "waypoints": waypoints,
                    },
                ],
            }
            path_objects.append(path_obj)

        biome_configs: list[dict[str, Any]] = []
        for biome in spec.biomes:
            biome_configs.append({
                "id": biome.id,
                "biomeType": biome.type.value,
                "groundMaterial": biome.ground_material,
                "foliageDensity": biome.foliage_density,
                "lightingProfile": biome.lighting_profile,
                "ambientSound": biome.ambient_sound or "",
                "gameplayModifiers": biome.gameplay_modifiers or {},
            })

        scene_data = {
            "formatVersion": "1.0",
            "engine": "Unity",
            "sceneName": request.level_name,
            "gridSettings": {
                "columns": spec.grid_columns,
                "rows": spec.grid_rows,
                "cellSize": scale_factor,
            },
            "gameObjects": game_objects,
            "pathObjects": path_objects,
            "biomeConfigs": biome_configs,
        }

        if not spec.zones:
            warnings.append("Level has no zones defined.")
        if not spec.routes:
            warnings.append("Level has no routes defined; NavMesh links may be incomplete.")

        return ExportResult(
            format=ExportFormat.UNITY_JSON,
            filename=f"{request.level_name}_Unity.json",
            content_type="application/json",
            data=scene_data,
            message=f"Successfully exported level '{request.level_name}' for Unity.",
            warnings=warnings,
        )

    def _export_glb(self, request: ExportRequest) -> ExportResult:
        spec = request.level_spec

        nodes: list[dict[str, Any]] = []
        meshes: list[dict[str, Any]] = []

        for zone in spec.zones:
            node = {
                "name": f"Zone_{zone.label}",
                "translation": [zone.position_x, 0.0, zone.position_y],
                "scale": [zone.width, 1.0, zone.height],
                "extras": {
                    "forgeflow_type": "zone",
                    "zone_type": zone.type.value,
                    "label": zone.label,
                },
            }
            nodes.append(node)
            meshes.append({
                "name": f"Mesh_Zone_{zone.id}",
                "primitives": [{"mode": 4, "comment": "Placeholder box geometry"}],
            })

        for poi in spec.pois:
            node = {
                "name": f"POI_{poi.label}",
                "translation": [poi.position_x, 0.0, poi.position_y],
                "scale": [1.0, 1.0, 1.0],
                "extras": {
                    "forgeflow_type": "poi",
                    "poi_type": poi.type.value,
                    "label": poi.label,
                },
            }
            nodes.append(node)

        for route in spec.routes:
            points_flat: list[float] = []
            for point in route.points:
                points_flat.extend([point.x, 0.0, point.y])
            node = {
                "name": f"Route_{route.label}",
                "extras": {
                    "forgeflow_type": "route",
                    "label": route.label,
                    "points": points_flat,
                    "color": route.color,
                },
            }
            nodes.append(node)

        glb_json = {
            "asset": {
                "version": "2.0",
                "generator": "ForgeFlow Level Exporter v1.0",
            },
            "scene": 0,
            "scenes": [
                {
                    "name": request.level_name,
                    "nodes": list(range(len(nodes))),
                }
            ],
            "nodes": nodes,
            "meshes": meshes if meshes else [{"name": "empty", "primitives": []}],
            "extras": {
                "forgeflow_level": request.level_name,
                "grid_columns": spec.grid_columns,
                "grid_rows": spec.grid_rows,
            },
        }

        warnings = [
            "GLB export generates a structural JSON preview. "
            "Full binary GLB with actual geometry requires a 3D mesh generation pipeline. "
            "Use this JSON as input for a glTF SDK to produce the final .glb file."
        ]

        return ExportResult(
            format=ExportFormat.GLB,
            filename=f"{request.level_name}.glb.json",
            content_type="application/json",
            data=glb_json,
            message=(
                f"Generated GLB structure for '{request.level_name}'. "
                f"This is a glTF 2.0 JSON structure; pipe through a glTF SDK for binary GLB output."
            ),
            warnings=warnings,
        )


def _hex_to_unreal_color(hex_color: str) -> dict[str, float]:
    """Convert a hex color string to Unreal Engine linear color dict."""
    hex_color = hex_color.lstrip("#")
    if len(hex_color) == 3:
        hex_color = "".join(c * 2 for c in hex_color)
    if len(hex_color) != 6:
        return {"R": 1.0, "G": 1.0, "B": 1.0, "A": 1.0}
    try:
        r = int(hex_color[0:2], 16) / 255.0
        g = int(hex_color[2:4], 16) / 255.0
        b = int(hex_color[4:6], 16) / 255.0
    except ValueError:
        return {"R": 1.0, "G": 1.0, "B": 1.0, "A": 1.0}
    return {"R": round(r, 4), "G": round(g, 4), "B": round(b, 4), "A": 1.0}
