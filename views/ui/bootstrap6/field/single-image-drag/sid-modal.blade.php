@teleport('uni.sid:' . $field->getId())
<dialog class="dialog dialog-lg c-sid-modal" id="{{ $field->getId('__modal') }}"
    data-sid="modal"
    aria-labelledby="{{ $field->getId('__modal-label') }}">
    <div class="dialog-header">
        <h4 class="dialog-title" id="{{ $field->getId('__modal-label') }}">
            @lang('unicorn.field.sid.crop')
        </h4>
        <button type="button" class="btn-close" onclick="this.closest('dialog').close()" aria-label="Close"></button>
    </div>
    <div class="dialog-body">
            <div class="c-sid-modal__loading">
                <span class="spinner-grow"></span>
            </div>
            <div class="c-sid-modal__content">
                <div class="c-sid-modal__img-container" data-sid="crop-container" style="height: 400px; visibility: hidden">
                    <img id="image" src="" alt="Picture" data-sid="cropper" style="height: 400px; visibility: hidden">
                </div>

                <div class="mt-3 d-flex justify-content-between align-items-center w-100">
                    <div>
                        <span class="fa fa-fw fa-search-plus"></span>
                        Scroll to zoom in/out
                    </div>
                    <div class="">
                        <button class="btn btn-solid theme-secondary btn-sm"
                            data-sid-toolbar="zoom-out">
                            <span class="fa fa-fw fa-search-minus"></span>
                        </button>
                        <button class="btn btn-solid theme-secondary btn-sm"
                            data-sid-toolbar="zoom-in">
                            <span class="fa fa-fw fa-search-plus"></span>
                        </button>
                        <button class="btn btn-solid theme-secondary btn-sm"
                            data-sid-toolbar="rotate-left">
                            <span class="fa fa-fw fa-undo"></span>
                        </button>
                        <button class="btn btn-solid theme-secondary btn-sm"
                            data-sid-toolbar="rotate-right">
                            <span class="fa fa-fw fa-redo"></span>
                        </button>
                        <button class="btn btn-solid theme-secondary btn-sm"
                            data-sid-toolbar="scale-x">
                            <span class="fa fa-fw fa-arrows-alt-h"></span>
                        </button>
                        <button class="btn btn-solid theme-secondary btn-sm"
                            data-sid-toolbar="scale-y">
                            <span class="fa fa-fw fa-arrows-alt-v"></span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    <div class="dialog-footer">
            <button type="button" class="btn btn-outline theme-secondary" onclick="this.closest('dialog').close()">
                <i class="fa fa-times"></i>
                @lang('unicorn.field.sid.close')
            </button>
            <button type="button" class="btn btn-solid theme-primary"
                data-sid="save-button"
                style="width: 150px"
            >
                <i class="fa fa-check"></i>
                @lang('unicorn.field.sid.ok')
            </button>
        </div>
</dialog>
@endTeleport
