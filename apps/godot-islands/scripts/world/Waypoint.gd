class_name IslandWaypoint
extends Node2D

## Soft column of light on the next place that matters.

var _ring: Polygon2D
var _beam: ColorRect
var _phase := 0.0
var _on := false


func _ready() -> void:
	z_index = 12
	_ring = Polygon2D.new()
	var pts := PackedVector2Array()
	for i in 20:
		var a := TAU * i / 20.0
		pts.append(Vector2(cos(a) * 22, sin(a) * 10))
	_ring.polygon = pts
	_ring.color = Color(0.85, 0.92, 1.0, 0.35)
	add_child(_ring)
	_beam = ColorRect.new()
	_beam.size = Vector2(10, 90)
	_beam.position = Vector2(-5, -90)
	_beam.color = Color(0.75, 0.88, 1.0, 0.18)
	add_child(_beam)
	visible = false


func point_at(world_pos: Vector2) -> void:
	if world_pos == Vector2.ZERO:
		_on = false
		visible = false
		return
	global_position = world_pos
	_on = true
	visible = true


func _process(delta: float) -> void:
	if not _on:
		return
	_phase += delta * 2.4
	var pulse := 0.55 + 0.45 * sin(_phase)
	scale = Vector2.ONE * (0.92 + pulse * 0.12)
	modulate.a = 0.45 + pulse * 0.4
