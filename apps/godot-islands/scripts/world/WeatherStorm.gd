class_name WeatherStorm
extends Node2D

signal struck

var target: Node2D
var _flash: ColorRect
var _timer := 0.0
var _next := 48.0
var _gust := 0.0


func setup(follow: Node2D) -> void:
	target = follow
	z_index = 70
	_add_rain("mid", 42 if GameState.quality == "high" else 22, 1.05, Color(0.78, 0.86, 0.94, 0.34), Vector2(0, -70), 0.9)
	_flash = ColorRect.new()
	_flash.color = Color(0.85, 0.9, 1.0, 0.0)
	_flash.size = Vector2(2200, 1400)
	_flash.position = Vector2(-1100, -700)
	_flash.z_index = 90
	_flash.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_flash)


func set_active(on: bool) -> void:
	visible = on
	set_process(on)


func _process(delta: float) -> void:
	if target:
		global_position = target.global_position
	_gust += delta
	var gust := 0.25 + 0.35 * sin(_gust * 0.35) + 0.2 * sin(_gust * 0.11)
	if randf() < 0.004:
		GameState.storm_intensity = randf_range(0.55, 1.0)
	GameState.wind = Vector2(0.28 + gust, 0.04)
	_timer += delta
	if _timer >= _next:
		_timer = 0.0
		_next = randf_range(70.0, 120.0)
		_lightning()
	if _flash and _flash.color.a > 0.0:
		_flash.color.a = max(_flash.color.a - delta * 1.6, 0.0)


func _lightning() -> void:
	_flash.color.a = 0.34 + GameState.storm_intensity * 0.12
	struck.emit()


func _add_rain(named: String, amount: int, life: float, color: Color, offset: Vector2, scale: float) -> void:
	var rain := GPUParticles2D.new()
	rain.name = named
	rain.amount = mini(GameState.particle_amount(amount), 48)
	rain.lifetime = life
	rain.preprocess = 0.4
	rain.position = offset
	rain.visibility_rect = Rect2(-1400, -900, 2800, 1800)
	var mat := ParticleProcessMaterial.new()
	mat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	mat.emission_box_extents = Vector3(1100, 80, 1)
	mat.direction = Vector3(0.28, 1, 0)
	mat.spread = 5.0
	mat.initial_velocity_min = 380.0 * scale
	mat.initial_velocity_max = 620.0 * scale
	mat.gravity = Vector3(70, 980, 0)
	mat.scale_min = 0.35 * scale
	mat.scale_max = 1.0 * scale
	mat.color = color
	rain.process_material = mat
	rain.texture = Gfx.raindrop()
	add_child(rain)
