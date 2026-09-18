class_name TPCamera
extends Camera3D

var target: Node3D
var distance := 4.15
var height := 1.62
var look_ahead := 5.2
var orbit := 0.0
var indoor := false
var _follow := 0.0
var _pitch := -0.08


func setup(follow: Node3D) -> void:
	target = follow
	current = true
	fov = 58.0
	near = 0.12
	far = 160.0
	if target:
		_follow = target.rotation.y
		_snap()


func add_look(yaw: float, pitch: float = 0.0) -> void:
	orbit = clampf(orbit + yaw, -1.25, 1.25)
	_pitch = clampf(_pitch + pitch, -0.82, 0.28)


func _physics_process(delta: float) -> void:
	if target == null:
		return
	if Input.is_key_pressed(KEY_Q):
		add_look(delta * 1.3)
	if Input.is_key_pressed(KEY_E):
		add_look(-delta * 1.3)
	_follow = lerp_angle(_follow, target.rotation.y, clampf(delta * 3.2, 0.0, 1.0))
	_place()


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion and Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT):
		var m := event as InputEventMouseMotion
		add_look(-m.relative.x * 0.006, -m.relative.y * 0.004)
		get_viewport().set_input_as_handled()


func _snap() -> void:
	_follow = target.rotation.y if target else 0.0
	orbit = 0.0
	_place()


func _place() -> void:
	var dist := 2.55 if indoor else distance
	var h := 1.35 if indoor else height
	var yaw := _follow + orbit
	var forward := Vector3(sin(yaw), 0.0, cos(yaw))
	var origin := target.global_position + Vector3(0, h, 0)
	var back := origin - forward * dist
	back.y += 0.5 + _pitch * -1.6
	global_position = back
	look_at(origin + forward * (3.2 if indoor else look_ahead) + Vector3(0, _pitch * 2.8, 0), Vector3.UP)
