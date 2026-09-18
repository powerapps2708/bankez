class_name IslandNpc
extends Node2D

const Draw := preload("res://scripts/core/Gfx.gd")
const InteractableScript := preload("res://scripts/world/Interactable.gd")
const SCALE := 2.05

signal talked(id: String)

var npc_id := ""
var _phase := 0.0
var _body: Polygon2D


func configure(pos: Vector2, who: String, coat: Color, hair: Color) -> void:
	position = pos
	npc_id = who
	_phase = randf() * TAU
	var visual := Node2D.new()
	visual.name = "Visual"
	visual.scale = Vector2(SCALE, SCALE)
	add_child(visual)
	Draw.oval(visual, Vector2(0, 18), 16, 6, Color(0.02, 0.03, 0.04, 0.45), 0)
	Draw.poly(visual, PackedVector2Array([
		Vector2(-11, 4), Vector2(-2, 4), Vector2(-3, 20), Vector2(-12, 20),
	]), Color(0.16, 0.12, 0.1), 1)
	Draw.poly(visual, PackedVector2Array([
		Vector2(2, 4), Vector2(11, 4), Vector2(12, 20), Vector2(3, 20),
	]), Color(0.14, 0.1, 0.08), 1)
	_body = Draw.poly(visual, PackedVector2Array([
		Vector2(-14, 8), Vector2(14, 8), Vector2(12, -20), Vector2(-12, -20),
	]), coat, 2)
	Draw.oval(visual, Vector2(0, -30), 11, 10, Color(0.42, 0.26, 0.18), 3)
	Draw.poly(visual, PackedVector2Array([
		Vector2(-13, -28), Vector2(13, -28), Vector2(11, -44), Vector2(0, -48), Vector2(-11, -44),
	]), hair, 4)
	var area = InteractableScript.new()
	area.setup(who, "Talk", 72.0)
	area.activated.connect(func(what: String) -> void: talked.emit(what))
	add_child(area)


func _process(delta: float) -> void:
	_phase += delta * 2.0
	if _body:
		_body.position.y = sin(_phase) * 0.8
