class_name IslandJoystick
extends Control

## Left half of the screen. Touch anywhere here to walk — the stick
## appears under your thumb. That's the control people actually hit.

signal moved(vector: Vector2)

const DEAD := 0.14

var radius := 92.0
var _touch_id := -1
var _origin := Vector2.ZERO
var _ring: ColorRect
var _knob: ColorRect


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP
	_ring = ColorRect.new()
	_ring.color = Color(0.1, 0.16, 0.24, 0.38)
	_ring.size = Vector2(radius * 2, radius * 2)
	add_child(_ring)
	_knob = ColorRect.new()
	_knob.color = Color(0.93, 0.96, 1.0, 0.82)
	_knob.size = Vector2(56, 56)
	add_child(_knob)
	_rest_visual()


func _rest_visual() -> void:
	_ring.size = Vector2(radius * 2, radius * 2)
	var rest := Vector2(size.x * 0.38, size.y * 0.72)
	if size.x < 8.0:
		rest = Vector2(120, 420)
	_origin = rest
	_ring.position = _origin - _ring.size * 0.5
	_knob.position = _origin - _knob.size * 0.5
	_ring.modulate.a = 0.7
	_knob.modulate.a = 0.7


func _input(event: InputEvent) -> void:
	if GameState.ui_blocking:
		return
	if not visible or not is_visible_in_tree():
		return
	if _touch_id != -1:
		_handle(event)
		return
	var local := _event_local(event)
	if local.x < 0.0 or local.y < 0.0 or local.x > size.x or local.y > size.y:
		return
	_handle(event)


func _gui_input(event: InputEvent) -> void:
	if GameState.ui_blocking:
		return
	if not visible or not is_visible_in_tree():
		return
	if _touch_id != -1:
		return
	_handle(event)


func _event_local(event: InputEvent) -> Vector2:
	if event is InputEventScreenTouch:
		return (event as InputEventScreenTouch).position - global_position
	if event is InputEventScreenDrag:
		return (event as InputEventScreenDrag).position - global_position
	if event is InputEventMouseButton:
		return (event as InputEventMouseButton).position - global_position
	if event is InputEventMouseMotion:
		return (event as InputEventMouseMotion).position - global_position
	return Vector2.ZERO


func _handle(event: InputEvent) -> void:
	var local := _event_local(event)
	if event is InputEventScreenTouch:
		var touch := event as InputEventScreenTouch
		if touch.pressed:
			if _touch_id != -1:
				return
			if local.x < 0.0 or local.y < 0.0 or local.x > size.x or local.y > size.y:
				return
		elif touch.index != _touch_id:
			return
		if touch.pressed and _touch_id == -1:
			_touch_id = touch.index
			_origin = local
			_ring.position = _origin - _ring.size * 0.5
			_ring.modulate.a = 1.0
			_knob.modulate.a = 1.0
			_update(_origin)
			get_viewport().set_input_as_handled()
		elif not touch.pressed and touch.index == _touch_id:
			_release()
			get_viewport().set_input_as_handled()
	elif event is InputEventScreenDrag:
		var drag := event as InputEventScreenDrag
		if drag.index != _touch_id:
			return
		_update(local)
		get_viewport().set_input_as_handled()
	elif event is InputEventMouseButton:
		var mb := event as InputEventMouseButton
		if mb.button_index != MOUSE_BUTTON_LEFT:
			return
		if mb.pressed:
			if local.x < 0.0 or local.y < 0.0 or local.x > size.x or local.y > size.y:
				return
			_touch_id = 0
			_origin = local
			_ring.position = _origin - _ring.size * 0.5
			_ring.modulate.a = 1.0
			_knob.modulate.a = 1.0
			_update(_origin)
			get_viewport().set_input_as_handled()
		elif _touch_id != -1:
			_release()
			get_viewport().set_input_as_handled()
	elif event is InputEventMouseMotion and _touch_id != -1:
		_update(local)
		get_viewport().set_input_as_handled()


func _update(local: Vector2) -> void:
	var delta := local - _origin
	if delta.length() > radius:
		delta = delta.normalized() * radius
	_knob.position = _origin + delta - _knob.size * 0.5
	var v := delta / radius
	if v.length() < DEAD:
		v = Vector2.ZERO
	moved.emit(v)


func _release() -> void:
	_touch_id = -1
	_rest_visual()
	moved.emit(Vector2.ZERO)


func snap_rest() -> void:
	if _touch_id == -1:
		_rest_visual()
