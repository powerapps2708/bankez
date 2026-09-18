class_name VillageHouse
extends Node2D

const Draw := preload("res://scripts/core/Gfx.gd")
const InteractableScript := preload("res://scripts/world/Interactable.gd")

var lit := true
var abandoned := false
var ajar := false
var door_id := ""
var door_verb := "Enter"
var wall := Color(0.46, 0.3, 0.2)
var roof := Color(0.34, 0.18, 0.14)
var size := Vector2(176, 128)

signal used(id: String)


func configure(opts: Dictionary) -> void:
	position = opts.get("pos", position)
	lit = opts.get("lit", true)
	abandoned = opts.get("abandoned", false)
	ajar = opts.get("ajar", abandoned)
	door_id = str(opts.get("door_id", ""))
	door_verb = str(opts.get("verb", "Enter"))
	wall = opts.get("wall", wall)
	roof = opts.get("roof", roof)
	size = opts.get("size", size)
	y_sort_enabled = true
	_build_art()
	Draw.blocker(self, Rect2(-size.x * 0.42, -32, size.x * 0.84, 38))
	if door_id != "":
		var area = InteractableScript.new()
		area.setup(door_id, door_verb, 92.0 if ajar else 70.0)
		area.position = Vector2(0, 22)
		area.activated.connect(func(what: String) -> void: used.emit(what))
		add_child(area)


func _build_art() -> void:
	var w := size.x
	var h := size.y
	Draw.blob(self, Vector2(6, 22), w * 0.5, 18, Color(0.08, 0.1, 0.08, 0.32), -1)
	Draw.box(self, Vector2(w * 0.2, -h + 34), Vector2(32, h - 24), wall.darkened(0.22), 1, Draw.wood())
	if not abandoned:
		Draw.box(self, Vector2(-w * 0.44, 10), Vector2(w * 0.88, 16), Color(0.32, 0.2, 0.12), 1, Draw.wood())
		Draw.box(self, Vector2(-w * 0.4, 6), Vector2(8, 22), Color(0.28, 0.16, 0.1), 2, Draw.wood())
		Draw.box(self, Vector2(w * 0.32, 6), Vector2(8, 22), Color(0.28, 0.16, 0.1), 2, Draw.wood())
	Draw.box(self, Vector2(-w * 0.4, -h + 40), Vector2(w * 0.8, h - 30), wall, 2, Draw.wood())
	Draw.box(self, Vector2(-w * 0.38, -h + 86), Vector2(w * 0.76, 6), wall.darkened(0.12), 3)
	Draw.poly(self, PackedVector2Array([
		Vector2(-w * 0.54, -h + 52), Vector2(0, -h - 22), Vector2(w * 0.54, -h + 52),
	]), roof.darkened(0.18), 4)
	Draw.poly(self, PackedVector2Array([
		Vector2(-w * 0.48, -h + 46), Vector2(0, -h - 10), Vector2(w * 0.48, -h + 46),
	]), roof, 5)
	for i in 6:
		Draw.box(self, Vector2(-w * 0.42 + i * (w * 0.14), -h + 24), Vector2(w * 0.12, 7), roof.lightened(0.1), 6)
	Draw.box(self, Vector2(w * 0.22, -h - 26), Vector2(20, 40), Color(0.34, 0.22, 0.18), 6, Draw.stone())
	if abandoned:
		Draw.box(self, Vector2(-w * 0.2, -h + 18), Vector2(18, 8), roof.darkened(0.3), 7)
		Draw.box(self, Vector2(w * 0.08, -8), Vector2(22, 6), Color(0.18, 0.28, 0.16, 0.7), 8, Draw.moss())
	if lit and not abandoned:
		_window(Vector2(-w * 0.24, -h + 74))
		_window(Vector2(w * 0.06, -h + 74))
		_smoke(Vector2(w * 0.27, -h - 26))
	else:
		_dark_window(Vector2(-w * 0.22, -h + 74))
		_dark_window(Vector2(w * 0.08, -h + 74))
	var door_c := Color(0.14, 0.09, 0.07) if abandoned else Color(0.24, 0.14, 0.1)
	if ajar:
		Draw.box(self, Vector2(-16, -28), Vector2(32, 46), Color(0.08, 0.05, 0.04), 8)
		Draw.poly(self, PackedVector2Array([
			Vector2(10, -26), Vector2(38, -18), Vector2(36, 16), Vector2(8, 14),
		]), door_c, 9)
		Draw.box(self, Vector2(30, -2), Vector2(5, 5), Color(0.82, 0.66, 0.28), 10)
		Draw.glow_light(self, Vector2(0, -6), Color(0.55, 0.38, 0.2), 0.4, 0.85)
	else:
		Draw.box(self, Vector2(-13, -26), Vector2(26, 42), door_c, 8, Draw.wood())
		Draw.box(self, Vector2(6, -6), Vector2(5, 5), Color(0.82, 0.66, 0.28), 9)
	if abandoned:
		Draw.poly(self, PackedVector2Array([Vector2(20, -38), Vector2(40, -12), Vector2(16, -10)]), Color(0.16, 0.12, 0.1, 0.85), 10)


func _window(pos: Vector2) -> void:
	Draw.box(self, pos, Vector2(28, 26), Color(0.16, 0.1, 0.08), 7)
	Draw.box(self, pos + Vector2(4, 4), Vector2(20, 18), Color(1.0, 0.78, 0.38), 8)
	Draw.box(self, pos + Vector2(13, 4), Vector2(3, 18), Color(0.18, 0.12, 0.08), 9)
	Draw.glow_light(self, pos + Vector2(14, 13), Color(1.0, 0.74, 0.36), 0.72, 1.45)


func _dark_window(pos: Vector2) -> void:
	Draw.box(self, pos, Vector2(28, 26), Color(0.1, 0.09, 0.08), 7)
	Draw.box(self, pos + Vector2(4, 4), Vector2(20, 18), Color(0.12, 0.16, 0.16, 0.75), 8)


func _smoke(pos: Vector2) -> void:
	var smoke := GPUParticles2D.new()
	smoke.position = pos
	smoke.amount = GameState.particle_amount(14)
	smoke.lifetime = 2.8
	var mat := ParticleProcessMaterial.new()
	mat.direction = Vector3(0.35, -1, 0)
	mat.initial_velocity_min = 8
	mat.initial_velocity_max = 20
	mat.gravity = Vector3(16, -8, 0)
	mat.scale_min = 0.5
	mat.scale_max = 1.4
	mat.color = Color(0.55, 0.58, 0.62, 0.32)
	smoke.process_material = mat
	add_child(smoke)
