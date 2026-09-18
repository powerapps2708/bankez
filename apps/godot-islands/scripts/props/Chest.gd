class_name IslandChest
extends Node2D

const Draw := preload("res://scripts/core/Gfx.gd")
const InteractableScript := preload("res://scripts/world/Interactable.gd")

signal used(id: String)

var chest_id := "village_chest"
var _lid: Polygon2D


func configure(pos: Vector2, what: String = "village_chest") -> void:
	position = pos
	chest_id = what
	_build()
	_refresh()
	var area = InteractableScript.new()
	area.setup(what, "Open", 52.0)
	area.activated.connect(func(id: String) -> void: used.emit(id))
	add_child(area)
	GameState.hunt_changed.connect(_refresh)


func _build() -> void:
	Draw.oval(self, Vector2(0, 12), 22, 8, Color(0.03, 0.03, 0.04, 0.4), 0)
	Draw.box(self, Vector2(-22, -12), Vector2(44, 24), Color(0.42, 0.24, 0.1), 2, Draw.wood())
	Draw.box(self, Vector2(-22, -2), Vector2(44, 5), Color(0.72, 0.58, 0.22), 3)
	_lid = Draw.poly(self, PackedVector2Array([
		Vector2(-24, -12), Vector2(24, -12), Vector2(20, -26), Vector2(-20, -26),
	]), Color(0.36, 0.2, 0.08), 4)
	Draw.box(self, Vector2(-4, -16), Vector2(8, 8), Color(0.78, 0.62, 0.2), 5)


func _refresh() -> void:
	if GameState.has_treasure(chest_id) and _lid:
		_lid.rotation = -0.7
		_lid.position = Vector2(-8, -18)
	var glint: Node = get_node_or_null("Glint")
	if not GameState.has_treasure(chest_id):
		if glint == null:
			var light := Draw.glow_light(self, Vector2(0, -8), Color(1.0, 0.82, 0.35), 0.7, 1.1)
			light.name = "Glint"
	elif glint:
		glint.queue_free()
