import { renderHook, waitFor } from '@testing-library/react-native';
import { endEditing } from '@/shared/presentation/core/end-editing';
import * as navigation from '@/shared/presentation/core/navigation';
import { FormContext, useFormActions } from '@/shared/presentation/core/use-form-actions';

// Mock dependencies
jest.mock('@/shared/presentation/core/navigation', () => ({
  goBack: jest.fn(),
}));

jest.mock('@/shared/presentation/core/end-editing', () => ({
  endEditing: jest.fn(() => Promise.resolve()),
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

const mockShowDiscardAlert = jest.fn();
const mockShowFormErrorAlert = jest.fn();

jest.mock('@/shared/presentation/core/show-alert', () => ({
  showAlert: jest.fn(() => ({
    showDiscardAlert: mockShowDiscardAlert,
    showFormErrorAlert: mockShowFormErrorAlert,
  })),
}));

describe('useFormActions', () => {
  const mockSaveForm = jest.fn();
  const mockGoBack = navigation.goBack as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('handleSave', () => {
    it('should call goBack immediately when form is not dirty', async () => {
      const { result } = await renderHook(() =>
        useFormActions({
          saveForm: mockSaveForm,
          isDirty: false,
          errors: {},
        })
      );

      await result.current.handleSave();

      expect(mockSaveForm).not.toHaveBeenCalled();
      expect(mockGoBack).toHaveBeenCalledTimes(1);
    });

    it('should save and navigate back when form is dirty and save succeeds', async () => {
      mockSaveForm.mockResolvedValue(true);

      const { result } = await renderHook(() =>
        useFormActions({
          saveForm: mockSaveForm,
          isDirty: true,
          errors: {},
        })
      );

      await result.current.handleSave();

      await waitFor(() => {
        expect(mockSaveForm).toHaveBeenCalledTimes(1);
        expect(mockGoBack).toHaveBeenCalledTimes(1);
      });
    });

    it('should save a form that is not dirty when asked to', async () => {
      mockSaveForm.mockResolvedValue(true);

      const { result } = await renderHook(() =>
        useFormActions({
          saveForm: mockSaveForm,
          isDirty: false,
          errors: {},
          saveWhenClean: true,
        })
      );

      await result.current.handleSave();

      expect(mockSaveForm).toHaveBeenCalledTimes(1);
      expect(mockGoBack).toHaveBeenCalledTimes(1);
    });

    it('should end editing before saving a dirty form', async () => {
      mockSaveForm.mockResolvedValue(true);
      const mockEndEditing = endEditing as jest.Mock;

      const { result } = await renderHook(() =>
        useFormActions({
          saveForm: mockSaveForm,
          isDirty: true,
          errors: {},
        })
      );

      await result.current.handleSave();

      expect(mockEndEditing).toHaveBeenCalledTimes(1);
      expect(mockEndEditing.mock.invocationCallOrder[0]).toBeLessThan(mockSaveForm.mock.invocationCallOrder[0]);
    });

    it('should end editing before going back from a form that is not dirty', async () => {
      const mockEndEditing = endEditing as jest.Mock;

      const { result } = await renderHook(() =>
        useFormActions({
          saveForm: mockSaveForm,
          isDirty: false,
          errors: {},
        })
      );

      await result.current.handleSave();

      expect(mockEndEditing).toHaveBeenCalledTimes(1);
      expect(mockEndEditing.mock.invocationCallOrder[0]).toBeLessThan(mockGoBack.mock.invocationCallOrder[0]);
    });

    it('should show error alert when save fails with validation errors', async () => {
      mockSaveForm.mockResolvedValue(false);
      const errors = { name: 'Name is required', email: 'Email is invalid' };

      const { result } = await renderHook(() =>
        useFormActions({
          saveForm: mockSaveForm,
          isDirty: true,
          errors,
        })
      );

      await result.current.handleSave();

      await waitFor(() => {
        expect(mockSaveForm).toHaveBeenCalledTimes(1);
        expect(mockShowFormErrorAlert).toHaveBeenCalledWith({
          errors,
          errorCount: 2,
        });
        expect(mockGoBack).not.toHaveBeenCalled();
      });
    });

    it('should not show error alert when save fails but no validation errors exist', async () => {
      mockSaveForm.mockResolvedValue(false);

      const { result } = await renderHook(() =>
        useFormActions({
          saveForm: mockSaveForm,
          isDirty: true,
          errors: {},
        })
      );

      await result.current.handleSave();

      await waitFor(() => {
        expect(mockSaveForm).toHaveBeenCalledTimes(1);
        expect(mockShowFormErrorAlert).not.toHaveBeenCalled();
        expect(mockGoBack).not.toHaveBeenCalled();
      });
    });
  });

  describe('handleCancel', () => {
    it('should call goBack immediately when form is not dirty', async () => {
      const { result } = await renderHook(() =>
        useFormActions({
          saveForm: mockSaveForm,
          isDirty: false,
          errors: {},
        })
      );

      await result.current.handleCancel();

      expect(mockShowDiscardAlert).not.toHaveBeenCalled();
      expect(mockGoBack).toHaveBeenCalledTimes(1);
    });

    it('should end editing before going back when form is not dirty', async () => {
      const mockEndEditing = endEditing as jest.Mock;

      const { result } = await renderHook(() =>
        useFormActions({
          saveForm: mockSaveForm,
          isDirty: false,
          errors: {},
        })
      );

      await result.current.handleCancel();

      expect(mockEndEditing).toHaveBeenCalledTimes(1);
      expect(mockEndEditing.mock.invocationCallOrder[0]).toBeLessThan(mockGoBack.mock.invocationCallOrder[0]);
    });

    it('should end editing before going back when user confirms discard', async () => {
      const mockEndEditing = endEditing as jest.Mock;

      const { result } = await renderHook(() =>
        useFormActions({
          saveForm: mockSaveForm,
          isDirty: true,
          errors: {},
        })
      );

      await result.current.handleCancel();
      await mockShowDiscardAlert.mock.calls[0][0].onConfirm();

      expect(mockEndEditing).toHaveBeenCalledTimes(1);
      expect(mockEndEditing.mock.invocationCallOrder[0]).toBeLessThan(mockGoBack.mock.invocationCallOrder[0]);
    });

    it('should show discard alert when form is dirty', async () => {
      const { result } = await renderHook(() =>
        useFormActions({
          saveForm: mockSaveForm,
          isDirty: true,
          errors: {},
        })
      );

      await result.current.handleCancel();

      expect(mockShowDiscardAlert).toHaveBeenCalledWith({
        onConfirm: expect.any(Function),
      });
      expect(mockGoBack).not.toHaveBeenCalled();
    });

    it('should call goBack when user confirms discard', async () => {
      const { result } = await renderHook(() =>
        useFormActions({
          saveForm: mockSaveForm,
          isDirty: true,
          errors: {},
        })
      );

      await result.current.handleCancel();

      // Simulate user confirming the discard alert
      const onConfirm = mockShowDiscardAlert.mock.calls[0][0].onConfirm;
      await onConfirm();

      expect(mockGoBack).toHaveBeenCalledTimes(1);
    });
  });

  describe('dependency updates', () => {
    it('should update handleSave when dependencies change', async () => {
      const { result, rerender } = await renderHook((props: FormContext) => useFormActions(props), {
        initialProps: {
          saveForm: mockSaveForm,
          isDirty: false,
          errors: {},
        },
      });

      await result.current.handleSave();
      expect(mockSaveForm).not.toHaveBeenCalled();

      // Change isDirty to true
      mockSaveForm.mockResolvedValue(true);
      await rerender({
        saveForm: mockSaveForm,
        isDirty: true,
        errors: {},
      });

      await result.current.handleSave();
      await waitFor(() => {
        expect(mockSaveForm).toHaveBeenCalledTimes(1);
      });
    });
  });
});
