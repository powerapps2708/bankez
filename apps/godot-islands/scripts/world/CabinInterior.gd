class_name CabinInterior
extends Node2D

const Draw := preload("res://scripts/core/Gfx.gd")
const InteractableScript := preload("res://scripts/world/Interactable.gd")

const WORLD := Rect2(0, 0, 1280, 820)
const SPAWN := Vector2(980, 620)

signal used(id: String)

var mid: Node2D


func build() -> void:
	_room()
	mid = Node2D.new()
	mid.name = "Mid"
	mid.y_sort_enabled = true
	add_child(mid)
	_furniture()
	_window_rain()
	_props()


func _room() -> void:
	var floor := Node2D.new()
	floor.z_index = -8
	add_child(floor)
	Draw.box(floor, Vector2(160, 120), Vector2(980, 580), Color(0.42, 0.28, 0.16), -8, Draw.wood())
	for i in 12:
		Draw.box(floor, Vector2(160, 120 + i * 48), Vector2(980, 3), Color(0.22, 0.14, 0.08, 0.28), -7)
	Draw.box(self, Vector2(160, 60), Vector2(980, 120), Color(0.32, 0.2, 0.14), -4, Draw.wood())
	Draw.box(self, Vector2(160, 60), Vector2(36, 660), Color(0.26, 0.16, 0.1), -3, Draw.wood())
	Draw.box(self, Vector2(1104, 60), Vector2(36, 660), Color(0.26, 0.16, 0.1), -3, Draw.wood())
	Draw.blocker(self, Rect2(160, 60, 980, 110))
	Draw.blocker(self, Rect2(160, 60, 44, 660))
	Draw.blocker(self, Rect2(1100, 60, 44, 660))
	Draw.blocker(self, Rect2(160, 680, 980, 40))


func _furniture() -> void:
	_fireplace(Vector2(380, 250))
	_table(Vector2(680, 430))
	_chair(Vector2(580, 450))
	_chair(Vector2(780, 464))
	_shelf(Vector2(960, 230))
	_cupboard(Vector2(1040, 360))
	_painting(Vector2(640, 130))
	_boots(Vector2(900, 590))
	_door(Vector2(1000, 640))
	_candles(Vector2(500, 360))


func _fireplace(pos: Vector2) -> void:
	var n := Node2D.new()
	n.position = pos
	mid.add_child(n)
	Draw.box(n, Vector2(-60, -40), Vector2(120, 90), Color(0.28, 0.2, 0.16), 2, Draw.stone())
	Draw.box(n, Vector2(-40, -10), Vector2(80, 50), Color(0.08, 0.06, 0.05), 3)
	Draw.blob(n, Vector2(0, 18), 18, 8, Color(0.16, 0.12, 0.1), 4)
	Draw.blocker(n, Rect2(-56, -10, 112, 40))
	var area = InteractableScript.new()
	area.setup("fireplace", "Inspect", 52.0)
	area.activated.connect(func(id: String) -> void: used.emit(id))
	n.add_child(area)


func _table(pos: Vector2) -> void:
	var n := Node2D.new()
	n.position = pos
	mid.add_child(n)
	Draw.box(n, Vector2(-70, -8), Vector2(140, 16), Color(0.4, 0.24, 0.12), 3, Draw.wood())
	Draw.box(n, Vector2(-66, 8), Vector2(10, 28), Color(0.3, 0.16, 0.1), 2, Draw.wood())
	Draw.box(n, Vector2(56, 8), Vector2(10, 28), Color(0.3, 0.16, 0.1), 2, Draw.wood())
	var map := Draw.box(n, Vector2(-28, -22), Vector2(62, 40), Color(0.82, 0.7, 0.44), 5, Draw.paper())
	map.rotation = -0.12
	Draw.glow_light(n, Vector2(4, -10), Color(1.0, 0.82, 0.45), 0.55, 1.0)
	Draw.blocker(n, Rect2(-70, -6, 140, 30))
	var area = InteractableScript.new()
	area.setup("cabin_map", "Inspect", 64.0)
	area.activated.connect(func(id: String) -> void: used.emit(id))
	n.add_child(area)


func _chair(pos: Vector2) -> void:
	var n := Node2D.new()
	n.position = pos
	mid.add_child(n)
	Draw.box(n, Vector2(-14, -6), Vector2(28, 12), Color(0.36, 0.22, 0.12), 3, Draw.wood())
	Draw.box(n, Vector2(-14, -28), Vector2(6, 28), Color(0.3, 0.16, 0.1), 2, Draw.wood())


func _shelf(pos: Vector2) -> void:
	var n := Node2D.new()
	n.position = pos
	mid.add_child(n)
	Draw.box(n, Vector2(-50, -8), Vector2(100, 10), Color(0.36, 0.22, 0.12), 3, Draw.wood())
	Draw.box(n, Vector2(-50, 20), Vector2(100, 10), Color(0.36, 0.22, 0.12), 3, Draw.wood())
	Draw.box(n, Vector2(-16, -22), Vector2(14, 16), Color(0.28, 0.16, 0.36), 4)
	Draw.box(n, Vector2(8, -20), Vector2(12, 14), Color(0.4, 0.2, 0.14), 4)
	var area = InteractableScript.new()
	area.setup("cabin_books", "Inspect", 50.0)
	area.activated.connect(func(id: String) -> void: used.emit(id))
	n.add_child(area)


func _cupboard(pos: Vector2) -> void:
	var n := Node2D.new()
	n.position = pos
	mid.add_child(n)
	Draw.box(n, Vector2(-28, -50), Vector2(56, 70), Color(0.32, 0.18, 0.12), 3, Draw.wood())
	Draw.box(n, Vector2(-22, -40), Vector2(20, 28), Color(0.16, 0.1, 0.06), 4)
	Draw.blocker(n, Rect2(-28, -20, 56, 40))
	var area = InteractableScript.new()
	area.setup("cupboard", "Inspect", 46.0)
	area.activated.connect(func(id: String) -> void: used.emit(id))
	n.add_child(area)


func _painting(pos: Vector2) -> void:
	var n := Node2D.new()
	n.position = pos
	add_child(n)
	Draw.box(n, Vector2(-28, -22), Vector2(56, 40), Color(0.22, 0.14, 0.08), 2)
	Draw.box(n, Vector2(-22, -16), Vector2(44, 28), Color(0.18, 0.28, 0.18), 3)
	var area = InteractableScript.new()
	area.setup("painting", "Inspect", 48.0)
	area.activated.connect(func(id: String) -> void: used.emit(id))
	n.add_child(area)


func _boots(pos: Vector2) -> void:
	var n := Node2D.new()
	n.position = pos
	mid.add_child(n)
	Draw.blob(n, Vector2(-8, 4), 10, 6, Color(0.22, 0.14, 0.08), 3)
	Draw.blob(n, Vector2(10, 6), 10, 6, Color(0.2, 0.12, 0.07), 3)
	var area = InteractableScript.new()
	area.setup("muddy_boots", "Inspect", 44.0)
	area.activated.connect(func(id: String) -> void: used.emit(id))
	n.add_child(area)


func _candles(pos: Vector2) -> void:
	var n := Node2D.new()
	n.position = pos
	mid.add_child(n)
	Draw.box(n, Vector2(-4, -10), Vector2(8, 18), Color(0.86, 0.78, 0.55), 4)
	Draw.glow_light(n, Vector2(0, -12), Color(1.0, 0.78, 0.4), 0.55, 0.9)


func _door(pos: Vector2) -> void:
	var n := Node2D.new()
	n.position = pos
	mid.add_child(n)
	Draw.box(n, Vector2(-18, -46), Vector2(36, 60), Color(0.22, 0.14, 0.1), 5, Draw.wood())
	Draw.box(n, Vector2(8, -16), Vector2(5, 5), Color(0.78, 0.62, 0.28), 6)
	var area = InteractableScript.new()
	area.setup("exit_cabin", "Leave", 58.0)
	area.activated.connect(func(id: String) -> void: used.emit(id))
	n.add_child(area)


func _window_rain() -> void:
	var n := Node2D.new()
	n.position = Vector2(820, 130)
	add_child(n)
	Draw.box(n, Vector2(-36, -28), Vector2(72, 56), Color(0.18, 0.14, 0.1), 2)
	Draw.box(n, Vector2(-30, -22), Vector2(60, 44), Color(0.16, 0.24, 0.3), 3)
	var rain := GPUParticles2D.new()
	rain.amount = GameState.particle_amount(40)
	rain.lifetime = 0.6
	rain.position = Vector2(0, -10)
	var mat := ParticleProcessMaterial.new()
	mat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	mat.emission_box_extents = Vector3(28, 4, 1)
	mat.direction = Vector3(0.2, 1, 0)
	mat.initial_velocity_min = 80
	mat.initial_velocity_max = 140
	mat.gravity = Vector3(20, 240, 0)
	mat.color = Color(0.75, 0.85, 0.92, 0.5)
	rain.process_material = mat
	n.add_child(rain)
	var area = InteractableScript.new()
	area.setup("cabin_window", "Inspect", 48.0)
	area.activated.connect(func(id: String) -> void: used.emit(id))
	n.add_child(area)


func _props() -> void:
	var papers := Node2D.new()
	papers.position = Vector2(460, 500)
	mid.add_child(papers)
	Draw.box(papers, Vector2(0, 0), Vector2(22, 16), Color(0.74, 0.62, 0.42), 2, Draw.paper())
	var area = InteractableScript.new()
	area.setup("old_papers", "Inspect", 42.0)
	area.activated.connect(func(id: String) -> void: used.emit(id))
	papers.add_child(area)
