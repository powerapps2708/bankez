class_name RainyWorld3D
extends Node3D

signal used(id: String)

const Art := preload("res://scripts/tp/Art3D.gd")
const Place := preload("res://scripts/tp/PaintedPlace.gd")
const InteractScript := preload("res://scripts/tp/Interact3D.gd")

const SPAWN := Vector3(0.0, 0.0, 2.2)
const INN_SPAWN := Vector3(-4.6, 0.0, 9.8)

var outdoor: Node3D
var inn: Node3D
var interacts: Array = []
var lanterns: Array = []
var house_bounds := AABB()
var _rng := RandomNumberGenerator.new()
var _lamps: Array = []


func build() -> void:
	_rng.randomize()
	_environment()
	outdoor = Node3D.new()
	outdoor.name = "Outdoor"
	add_child(outdoor)
	_ground()
	_sky_and_mountains()
	house_bounds = Place.cottage(outdoor)
	Place.under_tree(outdoor, Vector3(2.35, 0.0, 6.6), 1.08)
	_houses()
	_trees_and_bushes()
	_river_and_bridge()
	_clues()
	_bounds()


func _process(_delta: float) -> void:
	var t := Time.get_ticks_msec() * 0.001
	for light in lanterns:
		if light is OmniLight3D:
			light.light_energy = 2.15 + sin(t * 6.2 + light.global_position.z) * 0.2


func show_outdoor(on: bool) -> void:
	if outdoor:
		outdoor.visible = on
		outdoor.process_mode = Node.PROCESS_MODE_INHERIT if on else Node.PROCESS_MODE_DISABLED
	if inn:
		inn.visible = not on
		inn.process_mode = Node.PROCESS_MODE_INHERIT if not on else Node.PROCESS_MODE_DISABLED


func inside_house(pos: Vector3) -> bool:
	return house_bounds.has_point(pos)


func apply_reach(radius: float) -> void:
	for area in interacts:
		if area is Area3D and area.get_child_count() > 0:
			var col: Node = area.get_child(0)
			if col is CollisionShape3D and col.shape is SphereShape3D:
				(col.shape as SphereShape3D).radius = radius


func _unshaded(mi: MeshInstance3D) -> void:
	var m := mi.material_override as StandardMaterial3D
	if m:
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED


func _environment() -> void:
	var world := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.34, 0.42, 0.5)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.52, 0.6, 0.7)
	env.ambient_light_energy = 0.62
	env.fog_enabled = true
	env.fog_light_color = Color(0.58, 0.66, 0.74)
	env.fog_density = 0.014
	env.fog_aerial_perspective = 0.35
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.glow_enabled = GameState.quality != "low"
	env.glow_intensity = 0.28
	world.environment = env
	add_child(world)
	var sun := DirectionalLight3D.new()
	sun.light_color = Color(0.72, 0.8, 0.9)
	sun.light_energy = 0.55
	sun.shadow_enabled = false
	sun.rotation_degrees = Vector3(-38.0, 28.0, 0.0)
	add_child(sun)


func _ground() -> void:
	Art.ground(outdoor, "grass_bank.png", Vector2(36, 48), Vector3(0, -0.04, 16))
	Art.ground(outdoor, "wet_road.png", Vector2(5.4, 36), Vector3(0, 0.01, 14))
	Art.box_body(outdoor, Vector3(0, -0.25, 16), Vector3(36, 0.5, 48))
	for i in 4:
		var puddle := MeshInstance3D.new()
		var q := QuadMesh.new()
		q.size = Vector2(_rng.randf_range(0.8, 1.5), _rng.randf_range(0.45, 0.95))
		puddle.mesh = q
		var m := StandardMaterial3D.new()
		m.albedo_color = Color(0.18, 0.24, 0.3, 0.55)
		m.metallic = 0.45
		m.roughness = 0.08
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		puddle.material_override = m
		puddle.rotation.x = -PI * 0.5
		puddle.position = Vector3(_rng.randf_range(-1.4, 1.4), 0.025, 4.5 + i * 5.5)
		outdoor.add_child(puddle)


func _sky_and_mountains() -> void:
	var sky := Art.quad(outdoor, "rainy_sky.png", Vector2(80, 36), Vector3(0, 14, 48), PI, 1.0)
	var mt := Art.quad(outdoor, "mountain_falls.png", Vector2(52, 22), Vector3(0, 9.5, 36), PI, 0.95)
	_unshaded(sky)
	_unshaded(mt)


func _houses() -> void:
	_volume_house(4.5, 16.2, "house_thatch_b.png", 4.4, 5.2)
	_volume_house(-4.6, 18.4, "house_thatch_b.png", 4.2, 5.0)
	_lamp(Vector3(-2.6, 2.0, 7.2))
	_lamp(Vector3(2.8, 2.0, 10.5))


func _volume_house(x: float, z: float, file: String, w: float, h: float) -> void:
	Art.picture(outdoor, file, Vector2(w, h), Vector3(x, h * 0.48, z - 0.2), PI)
	Art.box_body(outdoor, Vector3(x, h * 0.26, z + 0.35), Vector3(w * 0.42, h * 0.52, 1.2))


func _lamp(pos: Vector3) -> void:
	if GameState.quality == "low" and lanterns.size() >= 2:
		return
	var light := OmniLight3D.new()
	light.light_color = Color(1.0, 0.72, 0.38)
	light.light_energy = 2.4 if GameState.quality != "low" else 1.4
	light.omni_range = 7.5
	light.position = pos
	outdoor.add_child(light)
	lanterns.append(light)


func _trees_and_bushes() -> void:
	Place.under_tree(outdoor, Vector3(-7.2, 0, 3.8), 0.72)
	Place.under_tree(outdoor, Vector3(-7.0, 0, 15.2), 0.64)
	Place.under_tree(outdoor, Vector3(6.4, 0, 18.8), 0.7)
	Place.under_tree(outdoor, Vector3(-5.8, 0, 22.0), 0.58)
	Place.under_tree(outdoor, Vector3(4.2, 0, 29.0), 0.66)
	for z in [4.0, 10.0, 16.0]:
		Art.picture(outdoor, "bush_rain.png", Vector2(1.45, 1.05), Vector3(-2.25, 0.5, z), PI)
		Art.picture(outdoor, "bush_rain.png", Vector2(1.45, 1.05), Vector3(-2.25, 0.5, z), PI * 0.5)
		Art.picture(outdoor, "bush_rain.png", Vector2(1.35, 1.0), Vector3(2.3, 0.48, z + 0.8), PI)
		Art.picture(outdoor, "bush_rain.png", Vector2(1.35, 1.0), Vector3(2.3, 0.48, z + 0.8), PI * 0.5)


func _river_and_bridge() -> void:
	var water := Art.ground(outdoor, "river_water.png", Vector2(24, 10), Vector3(0, 0.02, 24.5))
	var wm := water.material_override as StandardMaterial3D
	if wm:
		wm.roughness = 0.06
		wm.metallic = 0.22
		wm.albedo_color = Color(0.75, 0.88, 1.0, 0.92)
		wm.uv1_scale = Vector3(2.4, 1.4, 1)
	Art.box_body(outdoor, Vector3(0, 0.2, 24.0), Vector3(5.6, 0.4, 2.8))
	Place.plank_bridge(outdoor, Vector3(0, 0.0, 24.0))
	Art.picture(outdoor, "empty_dock.png", Vector2(4.2, 2.5), Vector3(5.8, 0.65, 26.2), PI - 0.3)


func _clues() -> void:
	Art.picture(outdoor, "prop_umbrella.png", Vector2(1.0, 0.85), Vector3(-1.8, 0.32, 12.5), PI)
	Art.flat(outdoor, "clue_footprints.png", Vector2(1.6, 1.05), Vector3(0.2, 0.05, 20.5))
	Art.flat(outdoor, "clue_rope.png", Vector2(1.15, 0.7), Vector3(5.2, 0.26, 25.8))
	Art.picture(outdoor, "clue_lantern.png", Vector2(0.75, 0.95), Vector3(1.8, 0.3, 16.5), PI)
	Art.flat(outdoor, "clue_note.png", Vector2(0.7, 0.52), Vector3(-1.6, 0.26, 23.4))
	Art.picture(outdoor, "prop_well.png", Vector2(1.6, 1.9), Vector3(2.55, 0.85, 4.4), PI)
	Art.picture(outdoor, "npc_fisher.png", Vector2(1.05, 2.0), Vector3(4.8, 0.95, 26.6), PI)
	_spot(Vector3(5.5, 0.2, 26.0), "empty_dock", "Inspect", 1.9)
	_spot(Vector3(5.2, 0.2, 25.8), "wet_rope", "Inspect", 1.5)
	_spot(Vector3(0.2, 0.2, 20.5), "footprints", "Inspect", 1.4)
	_spot(Vector3(-1.8, 0.2, 12.5), "dropped_umbrella", "Inspect", 1.4)
	_spot(Vector3(1.8, 0.2, 16.5), "broken_lantern", "Inspect", 1.4)
	_spot(Vector3(-1.6, 0.2, 23.4), "strange_note", "Inspect", 1.3)
	_spot(Vector3(4.8, 0.2, 26.8), "fisher", "Talk", 1.7)
	_spot(Vector3(2.55, 0.2, 4.5), "old_well", "Inspect", 1.5)
	_spot(Vector3(-6.75, 0.2, 11.2), "inn_hearth", "Inspect", 1.6)


func _spot(pos: Vector3, id: String, verb: String, reach: float) -> void:
	var area := InteractScript.new()
	outdoor.add_child(area)
	area.position = pos
	area.setup(id, verb, reach)
	area.activated.connect(func(what: String) -> void: used.emit(what))
	interacts.append(area)


func _bounds() -> void:
	Art.box_body(outdoor, Vector3(-10, 2, 16), Vector3(2, 6, 48))
	Art.box_body(outdoor, Vector3(10, 2, 16), Vector3(2, 6, 48))
	Art.box_body(outdoor, Vector3(0, 2, -3), Vector3(22, 6, 2))
	Art.box_body(outdoor, Vector3(0, 2, 34), Vector3(22, 6, 2))


func _inn_room() -> void:
	inn = Node3D.new()
	inn.name = "Inn"
	inn.visible = false
	add_child(inn)
	Art.ground(inn, "wet_road.png", Vector2(10, 10), Vector3(0, 0, 4))
	Art.box_body(inn, Vector3(0, -0.25, 4), Vector3(12, 0.5, 12))
	Art.quad(inn, "inn_interior.png", Vector2(9.2, 5.6), Vector3(0, 2.7, 8.2), PI)
	Art.box_body(inn, Vector3(0, 2, 8.6), Vector3(10, 5, 0.6))
	Art.box_body(inn, Vector3(-5.2, 2, 4), Vector3(0.6, 5, 10))
	Art.box_body(inn, Vector3(5.2, 2, 4), Vector3(0.6, 5, 10))
	var lamp := OmniLight3D.new()
	lamp.light_color = Color(1.0, 0.7, 0.38)
	lamp.light_energy = 3.2
	lamp.omni_range = 10.0
	lamp.position = Vector3(0, 2.4, 4.2)
	inn.add_child(lamp)
	var leave := InteractScript.new()
	leave.position = Vector3(0, 0.2, 0.6)
	inn.add_child(leave)
	leave.setup("leave_inn", "Leave", 1.8)
	leave.activated.connect(func(what: String) -> void: used.emit(what))
	var hearth := InteractScript.new()
	hearth.position = Vector3(-1.6, 0.2, 6.4)
	inn.add_child(hearth)
	hearth.setup("inn_hearth", "Inspect", 1.6)
	hearth.activated.connect(func(what: String) -> void: used.emit(what))
	inn.process_mode = Node.PROCESS_MODE_DISABLED
